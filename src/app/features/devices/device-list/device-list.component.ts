import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { combineLatest, map, startWith } from 'rxjs';
import { DevicesService } from '../../../core/services/devices.service';
import { SensorSimulatorService } from '../../../core/services/sensor-simulator.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { UnitFormatPipe } from '../../../shared/pipes/unit-format.pipe';

@Component({
  selector: 'app-device-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, StatusBadgeComponent, UnitFormatPipe],
  templateUrl: './device-list.component.html'
})
export class DeviceListComponent {
  readonly searchControl = new FormControl('', { nonNullable: true });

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
    private readonly simulator: SensorSimulatorService
  ) {}
}
