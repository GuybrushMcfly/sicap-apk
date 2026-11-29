# SICaP - App Android

App de celular hecha con React Native y Expo. No accede a la base de datos
directamente: usa las API de `sicap-next`.

## Variables

Copiar `.env.example` como `.env.local` con la dirección de `sicap-next`.

Nunca poner claves de Supabase ni de otros servicios en esta app: todo lo que
empieza con `EXPO_PUBLIC_` queda legible dentro del APK.

## Probar en el celular

1. Instalar Expo Go desde Play Store.
2. Conectar el celular y la PC a la misma red wifi.
3. En `sicap-next`: `npm run dev`
4. En esta carpeta: `npm start`
5. Escanear el código QR con Expo Go.

## Generar el APK

```
npx eas-cli build --platform android --profile preview
```

La dirección de producción está en `eas.json`.

## Publicar un cambio sin reinstalar

Para cambios de pantallas, textos, colores o lógica:

```
npm run publicar -- "Qué cambia"
```

La app instalada lo descarga al abrirse y lo muestra la vez siguiente. Antes,
publicar en `sicap-next` los cambios de API que ese cambio necesite.

No usar `eas update` suelto: tomaría la dirección local de `.env.local`.

**Si cambia algo nativo** (un paquete con código Android, ícono, nombre,
permisos o la versión de Expo) hay que subir `version` en `app.json`, generar un
APK nuevo e instalarlo. Si no se sube la versión, los celulares con el APK
anterior pueden recibir una actualización que no soportan y cerrarse.

## Documentación

- `CLAUDE.md`: reglas y contexto del proyecto.
- `.claude/specs/inventario.md`: pantallas y API.
- `.claude/specs/notificaciones-push.md`: pendiente de notificaciones.

## Estructura

- `src/app/`: pantallas (cada archivo es una pantalla)
- `src/components/`: piezas reutilizables
- `src/contexts/`: sesión (inactividad y cierre)
- `src/lib/`: llamadas a las API y validaciones
- `src/constants/`: colores y valores compartidos
- `assets/images/`: logo e íconos
- `icons/`: originales del logo
