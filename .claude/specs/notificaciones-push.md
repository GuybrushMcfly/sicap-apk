# Notificaciones push — para hacer a futuro

> Estado: **sin empezar** (anotado el 2026-11-29). Nada de esto está creado ni en la app, ni en `sicap-next`, ni en Supabase.

## Objetivo

Que el celular avise de novedades aunque la app esté cerrada.

## Propuesta de alcance inicial (a confirmar)

- Avisos: **Inscripciones nuevas** y **Comisiones para cerrar** (los que la app ya muestra como contador).
- Destinatarios: quienes tienen habilitada la acción correspondiente.
- Cuándo: solo cuando la cantidad sube respecto del último aviso a esa persona.

Falta definir: cada cuánto revisar, horario permitido (por ejemplo, días hábiles) y qué pantalla abre cada aviso.

## Cómo es hoy la web (revisado el 2026-11-29)

- Usa Web Push (VAPID). **No sirve para la app nativa.**
- La web consulta `/api/alertas_push` mientras está abierta (`app/(private)/ActivityProvider.tsx`) y llama a `/api/push/enviar`, que compara con `push_alertas_estado`. Sin la web abierta no sale nada.
- Tablas: `push_suscripciones` (`id`, `usuario_id`, `endpoint`, `p256dh`, `auth`, `creado_en`) y `push_alertas_estado` (`usuario_id`, `alerta`, `total`, `actualizado_en`).
- La función `alertas_gestion()` es `SECURITY DEFINER`, **no controla permisos** y devuelve totales generales. Una tarea del servidor puede usarla sin sesión de usuario, pero **el filtro de quién recibe cada aviso lo tiene que hacer la tarea**. Que no controle permisos es parte del pendiente de seguridad de `sicap-next` (funciones ejecutables sin iniciar sesión).
- La base ya tiene `pg_cron` con otros trabajos programados.

## Qué hace falta

| # | Parte | Detalle | Quién |
|--|---|---|---|
| 1 | Firebase (FCM) | Proyecto gratuito, app Android `ar.sicap.gestion`, `google-services.json` y clave de cuenta de servicio cargada en Expo (EAS credentials). **La clave nunca va al repo.** | Usuario, con guía |
| 2 | App | Paquete `expo-notifications` (y `expo-constants` para el `projectId`), pedir permiso, obtener el token, registrarlo al iniciar sesión y darlo de baja al salir; abrir la pantalla correspondiente al tocar el aviso | App |
| 3 | Supabase | Tabla nueva para los celulares (por ejemplo `push_dispositivos`: usuario, token, app, fecha de alta y último uso), con RLS. Revisar si `push_alertas_estado` sirve o conviene una propia, para que web y app no se pisen. **Requiere autorización** | `sicap-next` |
| 4 | API | `sicap-next/app/api/app/dispositivo` para registrar y borrar el token, con `getAuthenticatedUser()` | `sicap-next` |
| 5 | Envío | Tarea programada (Vercel Cron o `pg_cron` + endpoint protegido con secreto) que calcule totales, filtre destinatarios por permiso y envíe con el servicio de Expo (`https://exp.host/--/api/v2/push/send`). Borrar los tokens que respondan `DeviceNotRegistered` | `sicap-next` |

## Cuidados

- El texto del aviso viaja por servicios de Expo y Google: **solo cantidades**, sin nombres, CUIL ni datos personales.
- La tarea necesita acceso de servicio a la base: se usa solo en el servidor y nunca llega a la app.
- Es un **cambio nativo**: subir `version`, generar APK nuevo e instalarlo.
- Probar los avisos requiere el APK; no alcanza con Expo Go.
