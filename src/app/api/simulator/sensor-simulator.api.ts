import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subject, Subscription, filter, map } from 'rxjs';
import { Alert, AlertSeverity } from '../../core/models/alert.model';
import { Device, DeviceStatus } from '../../core/models/device.model';
import { SensorReading } from '../../core/models/sensor-reading.model';
import { createSensorStream } from '../../mocks/sensor-data-generator';
import { DevicesService } from '../devices/devices.api';
import { MOCK_ALERTS_HISTORY } from '../../mocks/alerts-history.mock';

@Injectable({ providedIn: 'root' })
export class SensorSimulatorService implements OnDestroy {
  private readonly readingBus = new Subject<SensorReading>();
  private readonly deviceSyncSubscription = new Subscription();
  private readonly deviceStreamSubscriptions = new Map<string, Subscription>();
  private readonly activeThresholdState = new Map<string, 'high' | 'low' | null>();

  private readonly latestReadingsSubject = new BehaviorSubject<Record<string, SensorReading>>({});
  private readonly historyByDeviceSubject = new BehaviorSubject<Record<string, SensorReading[]>>({});
  private readonly alertsSubject = new BehaviorSubject<Alert[]>(MOCK_ALERTS_HISTORY);

  readonly alerts$ = this.alertsSubject.asObservable();

  constructor(private readonly devicesService: DevicesService) {
    this.seedHistory();

    this.deviceSyncSubscription.add(
      this.devicesService.devices$.subscribe((devices) => {
        this.syncDeviceStreams(devices);
      })
    );
  }

  ngOnDestroy(): void {
    this.deviceSyncSubscription.unsubscribe();
    this.deviceStreamSubscriptions.forEach((subscription) => subscription.unsubscribe());
    this.deviceStreamSubscriptions.clear();
  }

  getDeviceStream(deviceId: string): Observable<SensorReading> {
    return this.readingBus.pipe(filter((reading) => reading.deviceId === deviceId));
  }

  getLatestReadings(): Observable<Record<string, SensorReading>> {
    return this.latestReadingsSubject.asObservable();
  }

  getAllHistory(): Observable<Record<string, SensorReading[]>> {
    return this.historyByDeviceSubject.asObservable();
  }

  getDeviceHistory(deviceId: string): Observable<SensorReading[]> {
    return this.historyByDeviceSubject.pipe(map((all) => all[deviceId] ?? []));
  }

  getAlertsForDevice(deviceId: string): Observable<Alert[]> {
    return this.alerts$.pipe(
      map((alerts) => alerts.filter((alert) => alert.deviceId === deviceId).sort((a, b) => b.timestamp.localeCompare(a.timestamp)))
    );
  }

  acknowledgeAlert(alertId: string): void {
    const updated = this.alertsSubject.value.map((alert) =>
      alert.id === alertId
        ? {
            ...alert,
            acknowledged: true
          }
        : alert
    );

    this.alertsSubject.next(updated);
  }

  private seedHistory(): void {
    const seed: Record<string, SensorReading[]> = {};
    const now = Date.now();

    this.devicesService.getCurrentDevices().forEach((device) => {
      const points = Array.from({ length: 12 }).map((_, index) => ({
        deviceId: device.id,
        value: device.lastReading,
        timestamp: new Date(now - (12 - index) * 2000),
        latencyMs: Math.round(40 + Math.random() * 120)
      }));

      seed[device.id] = points;
    });

    this.historyByDeviceSubject.next(seed);
  }

  private syncDeviceStreams(devices: Device[]): void {
    const currentIds = new Set(devices.map((device) => device.id));

    devices.forEach((device) => {
      this.ensureHistorySeed(device);

      const shouldHaveStream = device.status !== 'offline';
      const hasStream = this.deviceStreamSubscriptions.has(device.id);

      if (shouldHaveStream && !hasStream) {
        this.startStreamForDevice(device);
      }

      if (!shouldHaveStream && hasStream) {
        this.stopStreamForDevice(device.id);
      }
    });

    Array.from(this.deviceStreamSubscriptions.keys()).forEach((deviceId) => {
      if (!currentIds.has(deviceId)) {
        this.stopStreamForDevice(deviceId);
        this.dropDeviceCaches(deviceId);
      }
    });

    const filteredAlerts = this.alertsSubject.value.filter((alert) => currentIds.has(alert.deviceId));
    if (filteredAlerts.length !== this.alertsSubject.value.length) {
      this.alertsSubject.next(filteredAlerts);
    }
  }

  private startStreamForDevice(device: Device): void {
    this.activeThresholdState.set(device.id, null);

    const baseValue = this.latestReadingsSubject.value[device.id]?.value ?? device.lastReading;
    const variance = this.getVariance(device);
    const stream = createSensorStream(device.id, baseValue, variance, 2000);

    const subscription = stream.subscribe((reading) => {
      const enriched: SensorReading = {
        ...reading,
        latencyMs: Math.round(50 + Math.random() * 200)
      };

      this.handleReading(device.id, enriched);
    });

    this.deviceStreamSubscriptions.set(device.id, subscription);
  }

  private stopStreamForDevice(deviceId: string): void {
    this.deviceStreamSubscriptions.get(deviceId)?.unsubscribe();
    this.deviceStreamSubscriptions.delete(deviceId);
    this.activeThresholdState.delete(deviceId);
  }

  private ensureHistorySeed(device: Device): void {
    const history = this.historyByDeviceSubject.value;
    if (history[device.id]) {
      return;
    }

    const seededPoints = Array.from({ length: 6 }).map((_, index) => ({
      deviceId: device.id,
      value: device.lastReading,
      timestamp: new Date(Date.now() - (6 - index) * 2000),
      latencyMs: Math.round(40 + Math.random() * 80)
    }));

    this.historyByDeviceSubject.next({
      ...history,
      [device.id]: seededPoints
    });
  }

  private dropDeviceCaches(deviceId: string): void {
    const latest = { ...this.latestReadingsSubject.value };
    if (latest[deviceId]) {
      delete latest[deviceId];
      this.latestReadingsSubject.next(latest);
    }

    const history = { ...this.historyByDeviceSubject.value };
    if (history[deviceId]) {
      delete history[deviceId];
      this.historyByDeviceSubject.next(history);
    }
  }

  private handleReading(deviceId: string, reading: SensorReading): void {
    this.readingBus.next(reading);
    this.updateLatest(deviceId, reading);
    this.updateHistory(deviceId, reading);

    const device = this.devicesService.getCurrentDevices().find((candidate) => candidate.id === deviceId);
    if (!device) {
      return;
    }

    const status = this.calculateStatus(device, reading.value);
    this.devicesService.updateDeviceReading(deviceId, reading.value, reading.timestamp, status);

    if (device.alertEnabled) {
      this.evaluateThresholdAlert(device, reading, status);
    }
  }

  private updateLatest(deviceId: string, reading: SensorReading): void {
    this.latestReadingsSubject.next({
      ...this.latestReadingsSubject.value,
      [deviceId]: reading
    });
  }

  private updateHistory(deviceId: string, reading: SensorReading): void {
    const current = this.historyByDeviceSubject.value[deviceId] ?? [];
    const next = [...current, reading].slice(-50);

    this.historyByDeviceSubject.next({
      ...this.historyByDeviceSubject.value,
      [deviceId]: next
    });
  }

  private evaluateThresholdAlert(device: Device, reading: SensorReading, status: DeviceStatus): void {
    const currentState = this.activeThresholdState.get(device.id) ?? null;
    const newState = reading.value > device.maxThreshold ? 'high' : reading.value < device.minThreshold ? 'low' : null;

    if (newState === currentState) {
      return;
    }

    this.activeThresholdState.set(device.id, newState);

    if (!newState) {
      return;
    }

    const severity: AlertSeverity = status === 'critical' ? 'critical' : 'warning';
    const direction = newState === 'high' ? 'supera' : 'esta por debajo de';

    const alert: Alert = {
      id: `ALT-${Date.now()}-${Math.round(Math.random() * 1000)}`,
      deviceId: device.id,
      deviceName: device.name,
      type: 'threshold_exceeded',
      severity,
      message: `${device.name} ${direction} el umbral permitido (${reading.value} ${device.unit}).`,
      timestamp: reading.timestamp.toISOString(),
      acknowledged: false
    };

    this.alertsSubject.next([alert, ...this.alertsSubject.value].slice(0, 200));
  }

  private calculateStatus(device: Device, value: number): DeviceStatus {
    if (value > device.maxThreshold || value < device.minThreshold) {
      return 'critical';
    }

    const margin = (device.maxThreshold - device.minThreshold) * 0.1;
    const nearHigh = value > device.maxThreshold - margin;
    const nearLow = value < device.minThreshold + margin;

    return nearHigh || nearLow ? 'warning' : 'online';
  }

  private getVariance(device: Device): number {
    switch (device.type) {
      case 'temperature':
        return 4;
      case 'vibration':
        return 0.6;
      case 'energy':
        return 35;
      case 'humidity':
        return 6;
      case 'pressure':
        return 0.8;
      default:
        return 2;
    }
  }
}


