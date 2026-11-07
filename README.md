# SDA - Sistema de Mantenimiento Eléctrico

App web para el equipo de mantenimiento eléctrico del complejo SDA (Salón de Asambleas): catalogar focos, lámparas, enchufes, apagadores, fotoceldas y tableros por zona, con historial de reportes de mantenimiento por dispositivo.

Dos modos de navegación:
- **Mapa** — plano del complejo, se hace clic en una sala para ver sus dispositivos.
- **Lista** — todos los dispositivos agrupados por zona.

## Stack

- React 19 + Vite 8
- `vite-plugin-svgr` (los SVG del plano se importan como componentes React)
- `react-router-dom`
- Firebase: Authentication (correo/contraseña), Firestore, Storage (opcional)

## Configuración local

1. `npm install`
2. Copia `.env.local.example` a `.env.local` y llena las llaves de Firebase (Configuración del proyecto → tus apps → app web → `firebaseConfig`):
   ```
   VITE_FIREBASE_API_KEY=
   VITE_FIREBASE_AUTH_DOMAIN=
   VITE_FIREBASE_PROJECT_ID=
   VITE_FIREBASE_STORAGE_BUCKET=
   VITE_FIREBASE_MESSAGING_SENDER_ID=
   VITE_FIREBASE_APP_ID=
   ```
3. En la consola de Firebase del proyecto:
   - **Firestore Database** → crear base de datos (modo producción) → pegar el contenido de `firestore.rules` en la pestaña Reglas → Publicar.
   - **Authentication** → Sign-in method → habilitar "Correo electrónico/contraseña".
   - **Authentication** → Users → Add user, uno por cada técnico (no hay registro público en la app).
4. `npm run dev`

## Poblar las zonas por primera vez

Las 52 salas del plano general (`src/assets/SDA.svg`) no existen en Firestore hasta que se siembran una vez:

```
node scripts/seed-zonas.mjs <correo-tecnico> <contraseña>
```

Es seguro volver a correrlo — usa `merge`, no duplica documentos. La primera vez que se hace una consulta con filtro + orden nueva, Firestore puede pedir crear un índice compuesto (el error en consola trae un enlace directo para crearlo con un clic).

## Estructura de datos (Firestore)

- **`zonas`** — árbol de zonas de profundidad arbitraria (`zonaPadreId` apunta a la zona padre, `null` = aparece en el mapa general). `esHoja: true` = tiene dispositivos directamente. `tieneSvgPersonalizado: true` = usa un SVG dibujado a mano (hoy: el mapa general y `Auditorio`) en vez del fondo genérico. Para agregar más niveles a una zona que hoy es hoja: cambiar su `esHoja` a `false` y crear zonas hijas con `zonaPadreId` apuntando a ella — no requiere cambios de código.
- **`dispositivos`** — un documento por dispositivo, con `tipo`, `zonaId`, posición `{x, y}` (0–1, relativa al fondo de su zona), `estadoActual`, y `caracteristicas` (forma según el tipo, definida en `src/config/deviceSchemas.js`).
- **`dispositivos/{id}/reportes`** — historial de mantenimiento de cada dispositivo, ordenado por fecha.

Para agregar un nuevo SVG de zona dibujado a mano: colócalo en `src/assets/`, impórtalo y regístralo en `src/config/svgRegistry.js`, y marca la zona correspondiente con `tieneSvgPersonalizado: true` / `svgAsset: "<nombre>"` en Firestore.

## Scripts

- `npm run dev` — servidor de desarrollo
- `npm run build` — build de producción
- `npm run lint` — ESLint
- `npm run preview` — sirve el build de producción localmente

## Despliegue

No configurado todavía. La forma más simple con este stack es Firebase Hosting:
```
npm install -g firebase-tools
firebase login
firebase init hosting   # directorio público: dist, SPA: sí
npm run build
firebase deploy --only hosting
```
