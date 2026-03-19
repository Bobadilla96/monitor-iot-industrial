import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { Device, DeviceStatus } from '../../core/models/device.model';
import { MOCK_DEVICES } from '../../mocks/devices.mock';

export interface DeviceUpsertPayload {
  name: string;
  type: Device['type'];
  location: string;
  unit: string;
  minThreshold: number;
  maxThreshold: number;
  lastReading: number;
  status: DeviceStatus;
  alertEnabled: boolean;
}

@Injectable({ providedIn: 'root' })
export class DevicesService {
  private readonly devicesSubject = new BehaviorSubject<Device[]>(MOCK_DEVICES);
  readonly devices$ = this.devicesSubject.asObservable();

  getCurrentDevices(): Device[] {
    return this.devicesSubject.value;
  }

  getDeviceById$(deviceId: string): Observable<Device | undefined> {
    return this.devices$.pipe(map((devices) => devices.find((device) => device.id === deviceId)));
  }

  updateDeviceReading(deviceId: string, value: number, timestamp: Date, status: DeviceStatus): void {
    const updated = this.devicesSubject.value.map((device) =>
      device.id === deviceId
        ? {
            ...device,
            status,
            lastReading: value,
            lastUpdated: timestamp.toISOString()
          }
        : device
    );

    this.devicesSubject.next(updated);
  }

  updateAlertConfig(deviceId: string, minThreshold: number, maxThreshold: number, enabled: boolean): void {
    const updated = this.devicesSubject.value.map((device) =>
      device.id === deviceId
        ? {
            ...device,
            minThreshold,
            maxThreshold,
            alertEnabled: enabled
          }
        : device
    );

    this.devicesSubject.next(updated);
  }

  createDevice(payload: DeviceUpsertPayload): Device {
    const device: Device = {
      id: this.generateNextId(),
      name: payload.name.trim(),
      type: payload.type,
      location: payload.location.trim(),
      unit: payload.unit.trim(),
      minThreshold: Number(payload.minThreshold),
      maxThreshold: Number(payload.maxThreshold),
      lastReading: Number(payload.lastReading),
      status: payload.status,
      alertEnabled: payload.alertEnabled,
      lastUpdated: new Date().toISOString()
    };

    this.devicesSubject.next([...this.devicesSubject.value, device]);
    return device;
  }

  updateDevice(deviceId: string, payload: DeviceUpsertPayload): Device | null {
    let updatedDevice: Device | null = null;

    const updated = this.devicesSubject.value.map((device) => {
      if (device.id !== deviceId) {
        return device;
      }

      updatedDevice = {
        ...device,
        name: payload.name.trim(),
        type: payload.type,
        location: payload.location.trim(),
        unit: payload.unit.trim(),
        minThreshold: Number(payload.minThreshold),
        maxThreshold: Number(payload.maxThreshold),
        lastReading: Number(payload.lastReading),
        status: payload.status,
        alertEnabled: payload.alertEnabled,
        lastUpdated: new Date().toISOString()
      };

      return updatedDevice;
    });

    if (updatedDevice) {
      this.devicesSubject.next(updated);
    }

    return updatedDevice;
  }

  deleteDevice(deviceId: string): void {
    const updated = this.devicesSubject.value.filter((device) => device.id !== deviceId);
    this.devicesSubject.next(updated);
  }

  private generateNextId(): string {
    const maxId = this.devicesSubject.value.reduce((max, device) => {
      const numeric = Number(device.id.replace('DEV-', ''));
      return Number.isFinite(numeric) ? Math.max(max, numeric) : max;
    }, 0);

    return `DEV-${String(maxId + 1).padStart(3, '0')}`;
  }
}


