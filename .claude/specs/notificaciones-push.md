# Notificaciones push — pendiente

> Estado: **sin empezar** (anotado el 2026-11-29). Nada de esto está creado: ni el proyecto de Firebase, ni nada en la app, en `sicap-next` o en Supabase.

## Objetivo

Que el celular avise de novedades al instante aunque la app esté cerrada, como WhatsApp, con la bola de notificación en el ícono de la app.

## Cómo funciona

- Un servidor propio manda el aviso (push) y el teléfono lo muestra solo. Hay que armar ese envío.
- **La bola en el ícono** aparece cuando la app tiene una notificación sin ver. En la mayoría de los teléfonos es un punto; en algunos (como Samsung) puede mostrar el número. Android no permite ponerla sin notificación.
- Se puede mandar **sin sonido ni vibración**: queda la bola y el aviso en la barra de notificaciones.
- Se descartó que la app genere el aviso por su cuenta (sin push): con la app cerrada no se actualiza.

## Avisos propuestos (a confirmar)

| Aviso | Cuándo | Cómo |
|---|---|---|
| Inscripciones nuevas | Casi al instante | Agrupadas: como máximo un aviso cada 10 minutos, del tipo "Hay 12 inscripciones nuevas" |
| Comisiones para cerrar | Una vez por día, a la mañana | Quedan pendientes con el correr del tiempo, no entra nada nuevo |

- Destinatarios: quienes tienen habilitada la acción correspondiente.
- Solo cuando la cantidad sube respecto del último aviso a esa persona.

Volumen para dimensionar (90 días hasta el 2026-11-29): 588 inscripciones en 54 días con carga; mediana 4 o 5 por día, máximo 132.

### Falta definir

- Cada cuánto como máximo (propuesta: 10 minutos).
- Horario permitido (por ejemplo, días hábiles de 8 a 18).
- Con sonido o silenciosas.
- Qué pantalla abre cada aviso.
- Ícono de la notificación: dibujo blanco con fondo transparente. Probar con el del ícono monocromo.

## Cómo es hoy la web (revisado el 2026-11-29)

- Usa Web Push (VAPID). **No sirve para la app nativa.**
- La web consulta `/api/alertas_push` mientras está abierta (`app/(private)/ActivityProvider.tsx`) y llama a `/api/push/enviar`, que compara con `push_alertas_estado`. Sin la web abierta no sale nada.
- Tablas: `push_suscripciones` (`id`, `usuario_id`, `endpoint`, `p256dh`, `auth`, `creado_en`) y `push_alertas_estado` (`usuario_id`, `alerta`, `total`, `actualizado_en`).
- La función `alertas_gestion()` es `SECURITY DEFINER`, **no controla permisos** y devuelve totales generales. Una tarea del servidor puede usarla sin sesión de usuario, pero **el filtro de quién recibe cada aviso lo tiene que hacer la tarea**. Que no controle permisos es parte del pendiente de seguridad de `sicap-next` (funciones ejecutables sin iniciar sesión).
- En `alertas_gestion()`, "Inscripciones nuevas" cuenta `cursos_inscripciones` con `estado_inscripcion = 'Nueva'`, y "Comisiones para cerrar" sale de `cursos_comisiones_cierre_pendiente()`.
- La base ya tiene `pg_cron` con otros trabajos programados.

## Qué hace falta

| # | Parte | Detalle | Quién |
|--|---|---|---|
| 1 | Firebase (FCM) | Ver el paso a paso de abajo | Usuario, con guía |
| 2 | App | Paquete `expo-notifications` (y `expo-constants` para el `projectId`), pedir permiso, obtener el token, registrarlo al iniciar sesión y darlo de baja al salir; abrir la pantalla correspondiente al tocar el aviso | App |
| 3 | Supabase | Tabla nueva para los celulares (por ejemplo `push_dispositivos`: usuario, token, app, fecha de alta y último uso), con RLS. Revisar si `push_alertas_estado` sirve o conviene una propia, para que web y app no se pisen. **Requiere autorización** | `sicap-next` |
| 4 | API | `sicap-next/app/api/app/dispositivo` para registrar y borrar el token, con `getAuthenticatedUser()` | `sicap-next` |
| 5 | Disparo | Elegir entre las dos opciones de abajo. **Requiere autorización** | `sicap-next` y Supabase |
| 6 | Envío | Endpoint protegido con secreto que calcule totales, filtre destinatarios por permiso y envíe con el servicio de Expo (`https://exp.host/--/api/v2/push/send`). Borrar los tokens que respondan `DeviceNotRegistered` | `sicap-next` |

### Opciones para el disparo

| Opción | Demora | A tener en cuenta |
|---|---|---|
| Disparador en `cursos_inscripciones` que llama al endpoint | Segundos | Toca una tabla de producción: si falla el aviso, la inscripción tiene que guardarse igual. Para agrupar hay que sumar control aparte. Revisar si `pg_net` está disponible |
| Tarea programada cada pocos minutos (`pg_cron` o Vercel Cron) | Hasta el intervalo elegido | Agrupa sola y no toca la tabla de inscripciones |

Las comisiones para cerrar usan siempre la tarea programada, una vez por día.

## Paso a paso de Firebase (lo hace el usuario)

Es gratis. Los nombres de los botones pueden variar un poco.

1. **Crear el proyecto:** en `console.firebase.google.com`, con una cuenta de Google que no se vaya a perder → **Crear un proyecto** → nombre `SICaP` → Google Analytics desactivado.
2. **Agregar la app Android:** **Agregar app** → ícono de Android → nombre del paquete `ar.sicap.gestion` (exacto) → **Registrar app** → descargar `google-services.json`. Los pasos del SDK se saltean con **Siguiente**.
3. **Clave del servidor:** **Configuración del proyecto** → **Cuentas de servicio** → **Generar nueva clave privada** (descarga otro `.json`). **Es secreta:** no va al repo ni se manda por chat o mail.
4. **Cargarla en Expo:** `https://expo.dev/accounts/sicap/projects/sicap-apk/credentials` → **Android** → `ar.sicap.gestion` → **Service Credentials** → **FCM V1 service account key** → **Add a service account key** → subir el archivo del paso 3 y borrarlo de Descargas.
5. Dejar `google-services.json` en Descargas, **sin copiarlo al repo**.

### `google-services.json` (a confirmar)

Trae una clave que identifica a la app. Google no la considera secreta y va dentro del APK, pero la regla del proyecto es que no haya claves en el repo. Propuesta: cargarlo en Expo como variable de entorno de tipo archivo y dejarlo fuera de git (`android.googleServicesFile` tomado de esa variable).

## Publicación

- **Necesita un APK nuevo, una sola vez** (código nativo y permiso de notificaciones): subir `version` a 1.4.0, compilar e instalar encima. No alcanza con `npm run publicar`.
- La 1.3.0 sigue funcionando, pero no recibe avisos ni las actualizaciones publicadas para la 1.4.0.
- Después: frecuencia, horarios, textos y destinatarios se cambian en el servidor; pantallas y destino al tocar el aviso, con `npm run publicar`; ícono o color de la notificación, con otro APK.
- Orden: primero `sicap-next`, después la app.

## Cuidados

- El texto del aviso viaja por servicios de Expo y Google: **solo cantidades**, sin nombres, CUIL ni datos personales.
- La tarea necesita acceso de servicio a la base: se usa solo en el servidor y nunca llega a la app.
- Probar los avisos requiere el APK; no alcanza con Expo Go.
