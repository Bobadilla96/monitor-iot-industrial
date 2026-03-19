import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject, Subscription, filter, map } from 'rxjs';
import { Alert, AlertSeverity } from '../models/alert.model';
import { Device, DeviceStatus } from '../models/device.model';
import { SensorReading } from '../models/sensor-reading.model';
import { createSensorStream } from '../../mocks/sensor-data-generator';
import { DevicesService } from './devices.service';
import { MOCK_ALERTS_HISTORY } from '../../mocks/alerts-history.mock';

@Injectable({ providedIn: 'root' })
export class SensorSimulatorService {
  private readonly readingBus = new Subject<SensorReading>();
  private readonly streamSubscription = new Subscription();
  private readonly activeThresholdState = new Map<string, 'high' | 'low' | null>();

  private readonly latestReadingsSubject = new BehaviorSubject<Record<string, SensorReading>>({});
  private readonly historyByDeviceSubject = new BehaviorSubject<Record<string, SensorReading[]>>({});
  private readonly alertsSubject = new BehaviorSubject<Alert[]>(MOCK_ALERTS_HISTORY);

  readonly alerts$ = this.alertsSubject.asObservable();

  constructor(private readonly devicesService: DevicesService) {
    this.seedHistory();
    this.startStreams();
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

  private startStreams(): void {
    const devices = this.devicesService.getCurrentDevices().filter((device) => device.status !== 'offline');

    devices.forEach((device) => {
      this.activeThresholdState.set(device.id, null);

      const variance = this.getVariance(device);
      const stream = createSensorStream(device.id, device.lastReading, variance, 2000);

      this.streamSubscription.add(
        stream.subscribe((reading) => {
          const enriched: SensorReading = {
            ...reading,
            latencyMs: Math.round(50 + Math.random() * 200)
          };

          this.handleReading(device.id, enriched);
        })
      );
    });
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
