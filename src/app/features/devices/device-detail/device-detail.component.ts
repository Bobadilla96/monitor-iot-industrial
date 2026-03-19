import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { combineLatest, distinctUntilChanged, firstValueFrom, map, switchMap } from 'rxjs';
import { DevicesService } from '../../../core/services/devices.service';
import { SensorSimulatorService } from '../../../core/services/sensor-simulator.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { UnitFormatPipe } from '../../../shared/pipes/unit-format.pipe';
import { SensorReading } from '../../../core/models/sensor-reading.model';

@Component({
  selector: 'app-device-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, NgxChartsModule, StatusBadgeComponent, UnitFormatPipe],
  templateUrl: './device-detail.component.html'
})
export class DeviceDetailComponent {
  readonly chartView: [number, number] = [960, 320];

  private readonly deviceId$ = this.route.paramMap.pipe(
    map((params) => params.get('id') ?? ''),
    distinctUntilChanged()
  );

  readonly device$ = this.deviceId$.pipe(switchMap((deviceId) => this.devicesService.getDeviceById$(deviceId)));
  readonly history$ = this.deviceId$.pipe(switchMap((deviceId) => this.simulator.getDeviceHistory(deviceId)));
  readonly alerts$ = this.deviceId$.pipe(switchMap((deviceId) => this.simulator.getAlertsForDevice(deviceId)));

  readonly latestReading$ = combineLatest([this.deviceId$, this.simulator.getLatestReadings()]).pipe(
    map(([deviceId, latest]) => latest[deviceId])
  );

  readonly chartData$ = combineLatest([this.device$, this.history$]).pipe(
    map(([device, history]) => {
      if (!device || !history.length) {
        return [];
      }

      return this.toChartSeries(device.name, device.minThreshold, device.maxThreshold, history);
    })
  );

  constructor(
    private readonly route: ActivatedRoute,
    private readonly devicesService: DevicesService,
    private readonly simulator: SensorSimulatorService
  ) {}

  acknowledge(alertId: string): void {
    this.simulator.acknowledgeAlert(alertId);
  }

  async exportCsv(): Promise<void> {
    const device = await firstValueFrom(this.device$);
    const history = await firstValueFrom(this.history$);

    if (!device || !history.length) {
      return;
    }

    const header = 'timestamp,value,unit';
    const rows = history.map((item) => `${item.timestamp.toISOString()},${item.value},${device.unit}`);
    const csv = [header, ...rows].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const fileName = `${device.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;

    anchor.href = url;
    anchor.download = fileName;
    anchor.click();

    URL.revokeObjectURL(url);
  }

  private toChartSeries(deviceName: string, minThreshold: number, maxThreshold: number, history: SensorReading[]) {
    const points = history.map((entry) => ({
      name: this.formatTime(entry.timestamp),
      value: entry.value
    }));

    const minLine = history.map((entry) => ({
      name: this.formatTime(entry.timestamp),
      value: minThreshold
    }));

    const maxLine = history.map((entry) => ({
      name: this.formatTime(entry.timestamp),
      value: maxThreshold
    }));

    return [
      { name: `${deviceName} lectura`, series: points },
      { name: 'Umbral minimo', series: minLine },
      { name: 'Umbral maximo', series: maxLine }
    ];
  }

  private formatTime(date: Date): string {
    return new Date(date).toLocaleTimeString('es-ES', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }
}
