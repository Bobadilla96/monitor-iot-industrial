import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { combineLatest, map } from 'rxjs';
import { DevicesService } from '../../core/services/devices.service';
import { SensorSimulatorService } from '../../core/services/sensor-simulator.service';
import { Alert, AlertSeverity } from '../../core/models/alert.model';
import { Device } from '../../core/models/device.model';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { UnitFormatPipe } from '../../shared/pipes/unit-format.pipe';

interface DashboardMetrics {
  onlineDevices: number;
  totalDevices: number;
  pendingAlerts: number;
  avgTemperature: number;
  totalEnergy: number;
}

interface DashboardDeviceCard {
  id: string;
  name: string;
  location: string;
  status: Device['status'];
  unit: string;
  minThreshold: number;
  maxThreshold: number;
  reading: number;
  trendBars: number[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, StatusBadgeComponent, UnitFormatPipe],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent {
  readonly alerts$ = this.simulator.alerts$.pipe(
    map((alerts) => alerts.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 8))
  );

  readonly metrics$ = combineLatest([
    this.devicesService.devices$,
    this.simulator.getLatestReadings(),
    this.simulator.alerts$
  ]).pipe(
    map(([devices, latest, alerts]) => this.buildMetrics(devices, latest, alerts))
  );

  readonly deviceCards$ = combineLatest([
    this.devicesService.devices$,
    this.simulator.getLatestReadings(),
    this.simulator.getAllHistory()
  ]).pipe(
    map(([devices, latest, history]) => {
      return devices.map((device) => {
        const reading = latest[device.id]?.value ?? device.lastReading;
        const historyPoints = (history[device.id] ?? []).slice(-10).map((item) => item.value);

        return {
          id: device.id,
          name: device.name,
          location: device.location,
          status: device.status,
          unit: device.unit,
          minThreshold: device.minThreshold,
          maxThreshold: device.maxThreshold,
          reading,
          trendBars: this.normalizeBars(historyPoints)
        } satisfies DashboardDeviceCard;
      });
    })
  );

  constructor(
    private readonly devicesService: DevicesService,
    private readonly simulator: SensorSimulatorService
  ) {}

  acknowledge(alertId: string): void {
    this.simulator.acknowledgeAlert(alertId);
  }

  alertTone(alert: Alert): 'critical' | 'warning' | 'info' {
    return alert.severity === 'critical' ? 'critical' : alert.severity === 'warning' ? 'warning' : 'info';
  }

  alertLabel(severity: AlertSeverity): string {
    if (severity === 'critical') {
      return 'Critica';
    }

    if (severity === 'warning') {
      return 'Warning';
    }

    return 'Info';
  }

  private buildMetrics(
    devices: Device[],
    latest: Record<string, { value: number }>,
    alerts: Alert[]
  ): DashboardMetrics {
    const onlineDevices = devices.filter((device) => device.status !== 'offline').length;

    const temperatureDevices = devices.filter((device) => device.type === 'temperature');
    const avgTemperature =
      temperatureDevices.reduce((total, device) => total + (latest[device.id]?.value ?? device.lastReading), 0) /
      (temperatureDevices.length || 1);

    const totalEnergy = devices
      .filter((device) => device.type === 'energy')
      .reduce((total, device) => total + (latest[device.id]?.value ?? device.lastReading), 0);

    return {
      onlineDevices,
      totalDevices: devices.length,
      pendingAlerts: alerts.filter((alert) => !alert.acknowledged).length,
      avgTemperature,
      totalEnergy
    };
  }

  private normalizeBars(values: number[]): number[] {
    if (!values.length) {
      return Array.from({ length: 10 }).map(() => 30);
    }

    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;

    return values.map((value) => {
      const normalized = ((value - min) / range) * 85 + 15;
      return Math.round(normalized);
    });
  }
}
