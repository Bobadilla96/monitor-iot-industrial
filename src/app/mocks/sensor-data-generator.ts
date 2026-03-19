import { Observable, interval, map, startWith } from 'rxjs';
import { SensorReading } from '../core/models/sensor-reading.model';

export function createSensorStream(
  deviceId: string,
  baseValue: number,
  variance: number,
  intervalMs: number = 2000
): Observable<SensorReading> {
  let currentValue = baseValue;

  return interval(intervalMs).pipe(
    startWith(0),
    map(() => {
      const delta = (Math.random() - 0.5) * variance;
      currentValue += delta;

      const minRange = baseValue - variance * 2;
      const maxRange = baseValue + variance * 2;
      currentValue = Math.max(minRange, Math.min(maxRange, currentValue));

      return {
        deviceId,
        value: Math.round(currentValue * 10) / 10,
        timestamp: new Date()
      };
    })
  );
}

