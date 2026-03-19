import { Device } from '../core/models/device.model';

export const MOCK_DEVICES: Device[] = [
  { id: 'DEV-001', name: 'Temp Horno A', type: 'temperature', location: 'Planta 1 - Zona A', status: 'online', unit: 'C', minThreshold: 60, maxThreshold: 120, lastReading: 85.2, lastUpdated: '2026-03-19T10:30:00', alertEnabled: true },
  { id: 'DEV-002', name: 'Temp Horno B', type: 'temperature', location: 'Planta 1 - Zona B', status: 'online', unit: 'C', minThreshold: 55, maxThreshold: 115, lastReading: 78.5, lastUpdated: '2026-03-19T10:30:00', alertEnabled: true },
  { id: 'DEV-003', name: 'Vibracion Motor Principal', type: 'vibration', location: 'Planta 1 - Linea 1', status: 'online', unit: 'mm/s', minThreshold: 0, maxThreshold: 5, lastReading: 2.1, lastUpdated: '2026-03-19T10:30:00', alertEnabled: true },
  { id: 'DEV-004', name: 'Vibracion Bomba 2', type: 'vibration', location: 'Planta 2 - Bombas', status: 'online', unit: 'mm/s', minThreshold: 0, maxThreshold: 4.5, lastReading: 1.8, lastUpdated: '2026-03-19T10:30:00', alertEnabled: true },
  { id: 'DEV-005', name: 'Consumo Linea 1', type: 'energy', location: 'Planta 1', status: 'online', unit: 'kW', minThreshold: 0, maxThreshold: 500, lastReading: 342, lastUpdated: '2026-03-19T10:30:00', alertEnabled: true },
  { id: 'DEV-006', name: 'Consumo Linea 2', type: 'energy', location: 'Planta 2', status: 'warning', unit: 'kW', minThreshold: 0, maxThreshold: 620, lastReading: 540, lastUpdated: '2026-03-19T10:30:00', alertEnabled: true },
  { id: 'DEV-007', name: 'Humedad Almacen', type: 'humidity', location: 'Deposito Central', status: 'online', unit: '%', minThreshold: 30, maxThreshold: 70, lastReading: 58, lastUpdated: '2026-03-19T10:30:00', alertEnabled: true },
  { id: 'DEV-008', name: 'Humedad Laboratorio', type: 'humidity', location: 'Laboratorio', status: 'online', unit: '%', minThreshold: 35, maxThreshold: 65, lastReading: 50, lastUpdated: '2026-03-19T10:30:00', alertEnabled: true },
  { id: 'DEV-009', name: 'Presion Caldera', type: 'pressure', location: 'Planta 2', status: 'online', unit: 'bar', minThreshold: 1, maxThreshold: 10, lastReading: 6.2, lastUpdated: '2026-03-19T10:30:00', alertEnabled: true },
  { id: 'DEV-010', name: 'Presion Compresor', type: 'pressure', location: 'Planta 1 - Taller', status: 'online', unit: 'bar', minThreshold: 2, maxThreshold: 12, lastReading: 7.5, lastUpdated: '2026-03-19T10:30:00', alertEnabled: true },
  { id: 'DEV-011', name: 'Temp Camara Fria', type: 'temperature', location: 'Logistica', status: 'online', unit: 'C', minThreshold: -5, maxThreshold: 8, lastReading: 3.1, lastUpdated: '2026-03-19T10:30:00', alertEnabled: true },
  { id: 'DEV-012', name: 'Presion Tanque 4', type: 'pressure', location: 'Planta 3', status: 'offline', unit: 'bar', minThreshold: 1, maxThreshold: 9, lastReading: 0, lastUpdated: '2026-03-19T08:00:00', alertEnabled: false }
];

