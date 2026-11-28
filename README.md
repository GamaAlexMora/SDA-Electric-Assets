# SDA - Sistema de Mantenimiento Eléctrico

App web para el equipo de mantenimiento eléctrico del complejo SDA (Salón de Asambleas): catalogar focos, lámparas, enchufes, apagadores, fotoceldas y tableros por zona, con historial de reportes de mantenimiento por dispositivo, análisis de riesgos (DC-85) y un panel de tareas para organizar el trabajo del equipo.

## Módulos

- **Mapa**: plano del complejo; se hace clic en una sala para ver y ubicar sus dispositivos.
- **Lista**: todos los dispositivos agrupados por zona.
- **Ficha del dispositivo**: características, estado, historial de reportes y tareas vinculadas.
- **Análisis de Riesgos (DC-85)**: PDFs firmados vinculados a uno o varios dispositivos.
- **Tareas y Mantenimiento**:
  - **Tablero** Kanban (Pendiente / En progreso / Completada) filtrado por semana o mes.
  - **Agenda** semanal o mensual, con navegación Anterior / Hoy / Siguiente.
  - **Rutinas**: plantillas de mantenimiento recurrente que generan tareas solas para el periodo visible.
  - **Historial** de tareas completadas.
  - Detalle de cada tarea con fotos de evidencia, bitácora de eventos y vínculo con activos y DC-85.
  - **Orden de Trabajo en PDF** con anexo fotográfico.
  - Al **completar** una tarea se genera automáticamente un **reporte de mantenimiento** por cada activo vinculado (estado resultante *Óptimo*). El estado se corrige desde la ficha (**Características → Editar**) y el reporte se puede editar para actualizar las fechas de las características.
- **Personal** (solo administradores): miembros, equipos y roles; asignación de tareas a una persona, un equipo o "por asignar".

## Roles

| Rol | Puede |
| --- | --- |
| `administrador` | Todo: crear/editar/borrar dispositivos, zonas, DC-85, personal, tareas y rutinas. |
| `tecnico` | Ver todo; trabajar las tareas asignadas a su persona o a su equipo (cambiar estado, subir fotos, completar), crear reportes y editar los suyos, cambiar el estado de un activo. |

El rol se lee del Custom Claim `rol` o, si no existe, del campo `rol` en `usuarios/{uid}`. Una cuenta con `usuarios/{uid}.activo == false` pierde el acceso. Ver `scripts/set-rol.mjs`, `scripts/set-admin.cjs` y `scripts/remove-admin.cjs`.

## Stack

- React 19 + Vite 8
- `vite-plugin-svgr` (los SVG del plano se importan como componentes React)
- `react-router-dom`, `lucide-react`
- `@react-pdf/renderer` (Orden de Trabajo)
- Firebase 12: Authentication (correo/contraseña), Firestore, Storage
- Estilos en línea con tokens (`src/config/estilosUI.js`, `src/config/theme.js`) + `src/styles/interacciones.css` para hover/transiciones

## Desarrollo local con emuladores (recomendado)

No toca Firebase producción: usa el proyecto ficticio `demo-sda-electric-assets`.

Requisitos: Node 20+ y Java 21+ (lo pide el emulador de Firestore).

```
npm install
npm run emuladores        # terminal 1: Auth, Firestore y Storage (UI en http://localhost:4000)
npm run seed:emu          # terminal 2: cuentas, zonas, dispositivos, tareas y DC-85 de prueba
npm run dev:emu           # terminal 2: app en http://localhost:5173
```

Cuentas de prueba (contraseña `prueba123`): `admin@sda.test` (administrador), `tecnico@sda.test` y `tecnico2@sda.test` (técnicos).

`npm run emuladores:persistente` guarda los datos en `.emulador-datos/` al cerrar.

## Desarrollo contra Firebase real

1. `npm install`
2. Copia `.env.local.example` a `.env.local` y llena las llaves de Firebase (Configuración del proyecto → tus apps → app web → `firebaseConfig`).
3. `npm run dev`

### Poblar las zonas por primera vez

Las 52 salas del plano general (`src/assets/SDA.svg`) y sus subzonas no existen en Firestore hasta que se siembran una vez (requiere una cuenta administradora):

```
node scripts/seed-zonas.mjs <correo-admin> <contraseña>
```

Es seguro volver a correrlo: usa `merge`, no duplica documentos.

## Estructura de datos (Firestore)

- **`zonas`**: árbol de zonas (`zonaPadreId`, `null` = mapa general). `esHoja: true` = tiene dispositivos. `tieneSvgPersonalizado` / `svgAsset` = SVG dibujado a mano registrado en `src/config/svgRegistry.js`.
- **`dispositivos`**: `tipo`, `zonaId`, posición `{x, y}` (0–1), `estadoActual`, `caracteristicas` (según `src/config/deviceSchemas.js`).
- **`dispositivos/{id}/reportes`**: historial de mantenimiento. Los generados al completar una tarea llevan `origen: { tipo: "tarea", tareaId, ... }`.
- **`analisis_riesgos`**: DC-85 (PDF en Storage `analisis_riesgos/`) con los `deviceIds` que cubre.
- **`usuarios/{uid}`**: rol y estado de la cuenta.
- **`miembros`**, **`equipos`**: catálogo de Personal.
- **`tareas`** + **`tareas/{id}/eventos`**: tareas, su bitácora y fotos (Storage `tareas/{id}/`).
- **`plantillas_mantenimiento`**: rutinas recurrentes.

## Reglas e índices

- `firestore.rules`, `storage.rules` y `firestore.indexes.json` se versionan en el repo.
- `npm run test:reglas` prueba las reglas contra los emuladores (con `npm run emuladores` corriendo).
- `storage.rules` consulta Firestore para saber si alguien es admin; la primera vez que se publican, Firebase pide permiso para que Storage lea Firestore (aceptarlo).

## Scripts

- `npm run dev` / `npm run dev:emu`: servidor de desarrollo (Firebase real / emuladores)
- `npm run emuladores` / `npm run emuladores:persistente`: Firebase Emulator Suite
- `npm run seed:emu`: datos de prueba en los emuladores
- `npm run test:reglas`: pruebas de reglas de seguridad
- `npm run build`: build de producción
- `npm run lint`: ESLint
- `npm run preview`: sirve el build localmente

## Despliegue (Firebase Hosting)

`firebase.json` ya define Hosting (`dist`, SPA), Firestore (reglas + índices) y Storage.

```
npx firebase login
npm run build
npx firebase deploy --only firestore:rules,firestore:indexes,storage,hosting --project sda-electric-assets
```
