export interface SensorReading {
  deviceId: string;
  value: number;
  timestamp: Date;
  latencyMs?: number;
}

