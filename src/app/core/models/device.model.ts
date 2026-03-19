export type DeviceStatus = 'online' | 'offline' | 'warning' | 'critical';
export type SensorType = 'temperature' | 'vibration' | 'energy' | 'humidity' | 'pressure';

export interface Device {
  id: string;
  name: string;
  type: SensorType;
  location: string;
  status: DeviceStatus;
  unit: string;
  minThreshold: number;
  maxThreshold: number;
  lastReading: number;
  lastUpdated: string;
  alertEnabled: boolean;
}

