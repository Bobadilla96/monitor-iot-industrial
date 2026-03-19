export type AlertSeverity = 'info' | 'warning' | 'critical';
export type AlertType = 'threshold_exceeded' | 'device_offline' | 'connection_lost';

export interface Alert {
  id: string;
  deviceId: string;
  deviceName: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface AlertConfig {
  deviceId: string;
  minThreshold: number;
  maxThreshold: number;
  enabled: boolean;
}

