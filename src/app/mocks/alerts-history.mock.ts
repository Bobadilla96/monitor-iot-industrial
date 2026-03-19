import { Alert } from '../core/models/alert.model';

export const MOCK_ALERTS_HISTORY: Alert[] = [
  {
    id: 'ALT-001',
    deviceId: 'DEV-006',
    deviceName: 'Consumo Linea 2',
    type: 'threshold_exceeded',
    severity: 'warning',
    message: 'Consumo cercano al maximo permitido.',
    timestamp: '2026-03-19T10:05:00',
    acknowledged: false
  },
  {
    id: 'ALT-002',
    deviceId: 'DEV-012',
    deviceName: 'Presion Tanque 4',
    type: 'device_offline',
    severity: 'critical',
    message: 'Dispositivo sin conexion desde hace mas de 2 horas.',
    timestamp: '2026-03-19T08:10:00',
    acknowledged: true
  }
];

