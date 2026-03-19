import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { Device, DeviceStatus } from '../models/device.model';
import { MOCK_DEVICES } from '../../mocks/devices.mock';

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
}
