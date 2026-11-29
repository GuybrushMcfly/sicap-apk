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

## Estructura

- `src/app/`: pantallas (cada archivo es una pantalla)
- `src/components/`: piezas reutilizables
- `src/contexts/`: sesión (inactividad y cierre)
- `src/lib/`: llamadas a las API y validaciones
- `src/constants/`: colores y valores compartidos
- `assets/images/`: logo e íconos
- `icons/`: originales del logo
