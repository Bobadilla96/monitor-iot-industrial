import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './status-badge.component.html'
})
export class StatusBadgeComponent {
  @Input({ required: true }) tone!: 'online' | 'offline' | 'warning' | 'critical' | 'info';
  @Input({ required: true }) label!: string;

  toneClass(): string {
    switch (this.tone) {
      case 'online':
        return 'bg-teal-100 text-teal-800 border-teal-200';
      case 'offline':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'warning':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'critical':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      default:
        return 'bg-sky-100 text-sky-800 border-sky-200';
    }
  }
}

