import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { map } from 'rxjs';
import { SensorSimulatorService } from '../../../core/services/sensor-simulator.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-alert-list',
  standalone: true,
  imports: [CommonModule, StatusBadgeComponent],
  templateUrl: './alert-list.component.html'
})
export class AlertListComponent {
  readonly alerts$ = this.simulator.alerts$.pipe(
    map((alerts) => alerts.sort((a, b) => b.timestamp.localeCompare(a.timestamp)))
  );

  readonly pendingCount$ = this.alerts$.pipe(map((alerts) => alerts.filter((alert) => !alert.acknowledged).length));

  constructor(private readonly simulator: SensorSimulatorService) {}

  acknowledge(alertId: string): void {
    this.simulator.acknowledgeAlert(alertId);
  }

  tone(severity: 'info' | 'warning' | 'critical'): 'info' | 'warning' | 'critical' {
    return severity;
  }
}
