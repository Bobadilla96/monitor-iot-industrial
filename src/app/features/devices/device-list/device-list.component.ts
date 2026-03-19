import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { combineLatest, map, startWith } from 'rxjs';
import { DevicesService, DeviceUpsertPayload } from '../../../api/devices/devices.api';
import { SensorSimulatorService } from '../../../api/simulator/sensor-simulator.api';
import { Device, DeviceStatus, SensorType } from '../../../core/models/device.model';
import { AuthService } from '../../../core/services/auth.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { UnitFormatPipe } from '../../../shared/pipes/unit-format.pipe';

interface DeviceRow extends Device {
  reading: number;
}

@Component({
  selector: 'app-device-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, StatusBadgeComponent, UnitFormatPipe],
  templateUrl: './device-list.component.html'
})
export class DeviceListComponent {
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly showForm = signal(false);
  readonly editingDeviceId = signal<string | null>(null);
  readonly formError = signal('');

  readonly isAdmin = this.authService.getCurrentUser()?.role === 'admin';

  readonly typeOptions: SensorType[] = ['temperature', 'vibration', 'energy', 'humidity', 'pressure'];
  readonly statusOptions: DeviceStatus[] = ['online', 'warning', 'critical', 'offline'];

  readonly deviceForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    type: ['temperature' as SensorType, [Validators.required]],
    location: ['', [Validators.required, Validators.minLength(3)]],
    unit: ['C', [Validators.required]],
    minThreshold: [0, [Validators.required]],
    maxThreshold: [100, [Validators.required]],
    lastReading: [20, [Validators.required]],
    status: ['online' as DeviceStatus, [Validators.required]],
    alertEnabled: [true]
  });

  readonly rows$ = combineLatest([
    this.devicesService.devices$,
    this.simulator.getLatestReadings(),
    this.searchControl.valueChanges.pipe(startWith(''))
  ]).pipe(
    map(([devices, latest, search]) => {
      const normalized = search.trim().toLowerCase();

      return devices
        .map((device) => ({
          ...device,
          reading: latest[device.id]?.value ?? device.lastReading
        }))
        .filter((device) => {
          if (!normalized) {
            return true;
          }

          return (
            device.name.toLowerCase().includes(normalized) ||
            device.location.toLowerCase().includes(normalized) ||
            device.type.toLowerCase().includes(normalized)
          );
        })
        .sort((a, b) => a.name.localeCompare(b.name));
    })
  );

  constructor(
    private readonly devicesService: DevicesService,
    private readonly simulator: SensorSimulatorService,
    private readonly authService: AuthService,
    private readonly fb: FormBuilder
  ) {}

  openCreate(): void {
    if (!this.isAdmin) {
      return;
    }

    this.editingDeviceId.set(null);
    this.formError.set('');

    this.deviceForm.reset({
      name: '',
      type: 'temperature',
      location: '',
      unit: 'C',
      minThreshold: 0,
      maxThreshold: 100,
      lastReading: 20,
      status: 'online',
      alertEnabled: true
    });

    this.showForm.set(true);
  }

  openEdit(row: DeviceRow): void {
    if (!this.isAdmin) {
      return;
    }

    this.editingDeviceId.set(row.id);
    this.formError.set('');

    this.deviceForm.reset({
      name: row.name,
      type: row.type,
      location: row.location,
      unit: row.unit,
      minThreshold: row.minThreshold,
      maxThreshold: row.maxThreshold,
      lastReading: row.reading,
      status: row.status,
      alertEnabled: row.alertEnabled
    });

    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingDeviceId.set(null);
    this.formError.set('');
  }

  saveDevice(): void {
    if (!this.isAdmin) {
      return;
    }

    if (this.deviceForm.invalid) {
      this.deviceForm.markAllAsTouched();
      return;
    }

    const value = this.deviceForm.getRawValue();

    if (value.maxThreshold <= value.minThreshold) {
      this.formError.set('El umbral maximo debe ser mayor al minimo.');
      return;
    }

    const payload: DeviceUpsertPayload = {
      name: value.name,
      type: value.type,
      location: value.location,
      unit: value.unit,
      minThreshold: Number(value.minThreshold),
      maxThreshold: Number(value.maxThreshold),
      lastReading: Number(value.lastReading),
      status: value.status,
      alertEnabled: value.alertEnabled
    };

    const editingId = this.editingDeviceId();
    if (editingId) {
      const updated = this.devicesService.updateDevice(editingId, payload);
      if (!updated) {
        this.formError.set('No se pudo actualizar el dispositivo.');
        return;
      }
    } else {
      this.devicesService.createDevice(payload);
    }

    this.closeForm();
  }

  deleteDevice(row: DeviceRow): void {
    if (!this.isAdmin) {
      return;
    }

    const confirmed = window.confirm(`Eliminar dispositivo ${row.name} (${row.id})?`);
    if (!confirmed) {
      return;
    }

    this.devicesService.deleteDevice(row.id);
  }

  dialogTitle(): string {
    return this.editingDeviceId() ? 'Editar dispositivo' : 'Nuevo dispositivo';
  }

  submitLabel(): string {
    return this.editingDeviceId() ? 'Guardar cambios' : 'Crear dispositivo';
  }
}
