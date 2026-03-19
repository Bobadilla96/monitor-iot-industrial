# Monitor IoT Industrial (Angular)

Dashboard en tiempo real para monitorear sensores industriales con flujos RxJS simulados.

## Estado actual

- Login mock con roles `admin` y `operador`.
- Layout profesional con sidebar + header.
- Dashboard con metricas y cards en tiempo real.
- Inventario de dispositivos con filtro.
- Detalle de dispositivo con grafico en vivo (`ngx-charts`) y export CSV.
- Centro de alertas con reconocimiento.
- Configuracion de umbrales y activacion de alertas (admin editable, operador solo lectura).

## Stack

- Angular 17 (standalone + lazy routes)
- RxJS
- Tailwind CSS
- ngx-charts

## Credenciales demo

- Admin: `admin@demo.com` / `admin123`
- Operador: `operador@demo.com` / `operador123`

## Scripts

- `npm start`: desarrollo local
- `npm run build`: build de produccion
- `npm test`: tests unitarios (Karma por defecto Angular CLI)

## Ejecucion local

```bash
npm install
npm start
```

App en: `http://localhost:4200/`
