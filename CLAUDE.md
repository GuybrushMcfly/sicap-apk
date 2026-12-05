# SICaP — App Android (contexto para IA)

> Leer completo antes de trabajar. Detalle en `.claude/specs/`.

## 0. Reglas que no se rompen

1. **Nunca crear, borrar ni modificar nada en Supabase sin autorización explícita previa** (tablas, funciones, policies, permisos, datos, cron). Primero explicar qué hace falta y mostrar el SQL. Las consultas de solo lectura no requieren permiso. La base es la misma de producción.
2. **La app no habla con Supabase.** Todo pasa por las API de `sicap-next`.
3. **Ninguna clave en este repo ni en la app.** Todo lo que empieza con `EXPO_PUBLIC_` queda legible dentro del APK. Hoy la única variable es `EXPO_PUBLIC_API_URL`.
4. **Commit y push solo cuando se piden.** Directo a `main`, sin ramas.
5. **Hacer lo pedido y nada más.** No agregar pantallas, textos o detalles que no se pidieron.
6. **Verificar antes de afirmar** cómo funciona la base o el servidor: la documentación puede estar desactualizada.

## 1. Qué es

App de celular de SICaP (gestión de capacitación y carrera de personal). Nativa, con las pantallas de la **versión móvil web** de `sicap-next` y estructura de Android.

- Expo SDK 58 · React Native 0.88 · React 19 · TypeScript · expo-router
- Paquete Android: `ar.sicap.gestion`
- Producción: `https://sicap.dcycp.app` (definida en `eas.json`)
- Proyecto de Expo: `@sicap/sicap-apk`

## 2. Relación con `sicap-next`

Repo hermano (carpeta `../sicap-next`). Es el **servidor** de la app: login, sesión, permisos y datos, con las mismas cookies que la web.

- Las pantallas de la app se programan acá; las API, allá (las exclusivas de la app en `app/api/app/`).
- Un APK instalado no se actualiza con el deploy de la web: **no cambiar de forma incompatible** una respuesta que la app consume. La lista está en `.claude/specs/inventario.md` y en el `CLAUDE.md` de `sicap-next`.
- Orden al publicar algo que toca los dos: primero `sicap-next`, después la app. **Excepción:** si el servidor empieza a exigir un dato nuevo que la app manda (caso del código de seguridad, 2026-12-04), primero la app (el servidor viejo ignora el dato de más) y después `sicap-next`; al revés, la app vieja falla hasta recibir la actualización.
- **Código copiado a mano** (si cambia allá, cambiarlo acá):

| `sicap-next` | `sicap-apk` |
|---|---|
| `lib/comisiones/edicion.ts` | `src/lib/comisiones.ts` |
| `lib/relevamiento/{catalogo,reglas,types}.ts` | `src/lib/relevamiento/` |
| Cálculos de "Ver métricas cursos" | `src/lib/metricas.ts` |
| `lib/accesosMovil.ts` (títulos, orden, carpetas) | `src/lib/menu.ts` |
| `calcularKpis()` y filtro por estado de Ver liquidaciones | `src/lib/liquidaciones.ts` |

## 3. Estructura

```
src/
├── app/            # Rutas (expo-router): login, inicio, perfil, carpetas y acciones
├── pantallas/      # Una pantalla por acción del menú
├── components/     # Controles, formulario de login, menú, tarjetas, buscador de persona
├── contexts/       # Sesion (inactividad, keepalive) y Datos (menú y contadores)
├── hooks/          # useTema, usePedir
├── lib/            # API, huella, menú y lógica pura
└── constants/      # Colores
scripts/publicar.mjs  # Publica una actualización (EAS Update)
```

**Pantalla nueva:** acción en `src/lib/menu.ts` (módulo y acción **exactos** como en la base) + componente en `src/pantallas/` + entrada en `PANTALLAS` de `src/app/(app)/accion/[id].tsx`. Si es un módulo cuyo nombre lleva `/`, ponerle `slug`.

## 4. Sesión y acceso

- La app arranca siempre pidiendo ingreso; no restaura la sesión.
- Inactividad 20 minutos, keepalive cada 2 (igual que la web). Un 401 vuelve al login (`usePedir`).
- **Una sola sesión por usuario:** entrar en la app cierra la sesión web, y al revés.
- El menú sale de `GET /api/app/menu`; solo se abren las acciones habilitadas.
- **Huella** (`src/lib/huella.ts`): CUIL y contraseña quedan cifrados en el teléfono (`expo-secure-store` con `requireAuthentication`) y se usan con el login de siempre. Se ofrece después de entrar con contraseña; se activa y desactiva desde Perfil. Se borra si el login responde 401 (un solo intento, para no sumar al bloqueo), si hay que cambiar la contraseña o si cambian las huellas del teléfono.

- **Código de seguridad (MFA, 2026-12-04):** "Guardar roles" en Asignar roles abre `src/components/CodigoSeguridad.tsx`, que pide el código de 6 números de la app autenticadora (Google o Microsoft Authenticator) y lo manda en el mismo pedido de guardar (`codigo`); lo verifica `sicap-next`. Un código incorrecto se muestra dentro de la ventana para probar con el siguiente. El celular no se registra desde la app: lo hace el administrador con `npm run registrar-celular` en `sicap-next`. No confundir con la **huella** del login, que solo guarda la contraseña en el teléfono y no reemplaza al código.

- **Verificación "no soy un robot" (Cloudflare Turnstile, 2026-12-05):** `/api/login` exige un código de Turnstile cuando en Vercel está cargada `TURNSTILE_SECRET_KEY`. La app lo obtiene con `src/components/VerificacionHumana.tsx`: una vista web (`react-native-webview`) oculta que carga `/verificacion-app` de `sicap-next` (Cloudflare solo muestra el widget en el dominio de SICaP) y le pasa el código; se manda como `turnstileToken`. Casi nunca se ve; si Cloudflare pide un clic, aparece como cartel "Verificación de seguridad". Cada código sirve una vez: tras cada intento se pide otro (`reiniciar()`). Mientras no hay código, el botón dice "Verificando..." y la huella espera; si falla, el botón pasa a "Reintentar verificación". **`react-native-webview` es nativo: hace falta compilar e instalar un APK nuevo, no alcanza con una actualización (EAS Update).** Ninguna clave en la app: el widget usa la clave del sitio, que vive en `sicap-next`.

## 5. Diseño

- Tema claro u oscuro según el teléfono (`useColores` / `useEstilos`), incluido el login: en claro queda el mismo diseño oscuro con los campos blancos. Logo original de la web; sin "¿Olvidaste tu contraseña?".
- Botones del menú **sin subtítulos**.
- Inicio en **grilla** de dos por fila; dentro de las carpetas, lista.
- Iconos del menú en **círculos naranja SICaP** con el dibujo oscuro, en claro y en oscuro: sin un color por módulo.
- Barra inferior **a todo el ancho** en todas las pantallas (`src/components/BarraInferior.tsx`), como la web móvil: Menú, Perfil (en el inicio) o Volver (en el resto) y Salir. Ningún botón marcado; el naranja aparece al tocar.
- Relieve (`degradadoNaranja`, `relieveNaranja` y `sombraNaranja`) solo en los iconos del menú; el degradado, además, en la cabecera de la tarjeta de Ver datos agentes.
- Globos de avisos en **rojo** con el número en blanco.
- Filtros con **desplegables** (`Desplegable`, `DesplegableMultiple`), como en la web; no chips donde la web usa una lista.
- Textos en voseo, salvo el relevamiento, que va de **usted**.
- No inventar nombres de botones: usar los de la web; si no existe, preguntar.
- Formato y comportamiento: tomar como referencia la versión móvil web.

## 6. Trabajar en el proyecto

- Probar: `npm run dev` en `sicap-next`, `.env.local` con la IP de la PC y `npm start` acá (Expo Go).
- Antes de dar algo por terminado: `npx tsc --noEmit`, `npx expo export --platform android --output-dir dist --clear` (borrar `dist` después) y `npx expo-doctor`.
- Compilar sin errores no es haberlo visto: decir si no se probó en un teléfono.
- Instalar un paquete: `npx expo install <paquete>`. En esta PC suele fallar al llamar a npm pero actualiza `package.json`; completar con `npm.cmd install`.

## 7. Publicar

| Cambio | Cómo llega al celular |
|---|---|
| Pantallas, textos, colores, lógica | `npm run publicar -- "Qué cambia"` (se descarga al abrir la app y se ve la vez siguiente) |
| Paquete con código nativo, ícono, nombre, permisos o versión de Expo | Subir `version` en `app.json`, `npx eas-cli build --platform android --profile preview` e instalar el APK |

- El APK se compila solo para ARM (`ORG_GRADLE_PROJECT_reactNativeArchitectures` en `eas.json`): no corre en emuladores `x86`.
- **No usar `eas update` suelto:** tomaría la dirección local de `.env.local`. El script usa la de `eas.json`.
- `runtimeVersion` sigue a `version`: si cambia algo nativo y no se sube la versión, un APK viejo puede recibir una actualización que no soporta y cerrarse.
- La firma de Android la guarda Expo; todas las versiones usan la misma, por eso se instalan encima.

## 8. Pendientes

- **Notificaciones push:** diseño anotado, sin empezar. `.claude/specs/notificaciones-push.md`.
- Relevamiento: el filtro "Ruta" usa chips; en la web es un desplegable.

## Mantenimiento

Actualizar este archivo y los specs cuando cambie una pantalla, una API consumida, la forma de publicar o una regla. No anotar nombres ni CUIL de personas.
