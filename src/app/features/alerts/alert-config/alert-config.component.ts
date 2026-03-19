import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { DevicesService } from '../../../core/services/devices.service';

interface AlertConfigRow {
  deviceId: string;
  name: string;
  unit: string;
  minThreshold: number;
  maxThreshold: number;
  enabled: boolean;
}

@Component({
  selector: 'app-alert-config',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './alert-config.component.html'
})
export class AlertConfigComponent {
  readonly rows = signal<AlertConfigRow[]>(
    this.devicesService.getCurrentDevices().map((device) => ({
      deviceId: device.id,
      name: device.name,
      unit: device.unit,
      minThreshold: device.minThreshold,
      maxThreshold: device.maxThreshold,
      enabled: device.alertEnabled
    }))
  );

  readonly isAdmin = computed(() => this.authService.getCurrentUser()?.role === 'admin');
  readonly saved = signal(false);

  constructor(
    private readonly devicesService: DevicesService,
    private readonly authService: AuthService
  ) {}

  save(): void {
    if (!this.isAdmin()) {
      return;
    }

    this.rows().forEach((row) => {
      this.devicesService.updateAlertConfig(row.deviceId, Number(row.minThreshold), Number(row.maxThreshold), row.enabled);
    });

    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 1500);
  }
}
