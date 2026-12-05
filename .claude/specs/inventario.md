# Inventario de la app

> Pantallas, permisos y API consumidas. Actualizar cuando cambie algo.
> Armado el 2026-11-29 a partir del código.

## Pantallas

| Carpeta | Pantalla | Acción en la base (módulo · acción) | Archivo en `src/pantallas/` | Modifica datos |
|---|---|---|---|:--:|
| Inscripciones | Inscripciones nuevas | Inscripciones · Ver nuevas | `Inscripciones.tsx` (`soloNuevas`) | No |
| Inscripciones | Ver inscripciones | Inscripciones · Ver inscripciones | `Inscripciones.tsx` | No |
| Comisiones | Editar comisiones | Comisiones · Editar comisiones | `EditarComisiones.tsx`, `FormEdicionComision.tsx` | **Sí** |
| Comisiones | Cerrar comisiones | Comisiones · Cerrar comisiones | `CerrarComisiones.tsx` | **Sí** |
| Tramos | Ver postulaciones | Tramos · Ver postulaciones | `VerPostulaciones.tsx` | No |
| (suelta) | Ver créditos | Créditos/Evaluaciones · Ver créditos | `VerCreditos.tsx` | No |
| Personal | Ver datos agentes | Personal · Ver datos agentes | `VerDatosAgentes.tsx` | No |
| Liquidación HC | Ver liquidaciones | Liquidacion HC · Ver liquidaciones | `VerLiquidaciones.tsx` | No |
| (suelta) | Mi historial de capacitación | Capacitaciones · Ver historial | `Historial.tsx` | No |
| (suelta) | Relevamiento de capacitación | Relevamiento Capacitación · Completar relevamiento | `Relevamiento.tsx`, `relevamiento/` | **Sí** |
| Estadísticas/Informes | Ver métricas cursos | Estadísticas/Informes · Ver métricas cursos | `MetricasCursos.tsx`, `metricas/` | No |
| Zona Gestión | Uso de apps | Zona Gestión · Ver uso apps | `UsoApps.tsx` | No |
| Configuración | Blanquear password | Configuración · Blanquear password | `BlanquearPassword.tsx` | **Sí** |
| Configuración | Asignar roles | Configuración · Gestionar permisos | `AsignarRoles.tsx` | **Sí** |

Las pantallas que modifican datos escriben en la base real, también al probar con Expo Go.

## API de `sicap-next` que consume

| API | Quién la usa |
|---|---|
| `/api/login`, `/api/cambiar-password` | Login |
| `/api/keepalive`, `/api/logout` | Sesión |
| `/api/app/menu`, `/api/alertas_push` | Menú y contadores |
| `/api/inscripciones/buscar` | Inscripciones |
| `/api/comisiones/buscar`, `crear`, `cronograma-rango`, `editar-completa` | Editar comisiones |
| `/api/comisiones/cerrar` | Cerrar comisiones |
| `/api/tramos/catalogos`, `/api/tramos/postulaciones` | Ver postulaciones |
| `/api/creditos/buscar`, `/api/creditos/promocion-tramo` | Ver créditos |
| `/api/personal/buscar`, `/api/personal/ficha-agente` | Ver datos agentes |
| `/api/liquidacion-hc/ver-liquidaciones`, `/api/app/ver-liquidaciones/informe` | Ver liquidaciones |
| `/api/capacitaciones/historial` | Historial |
| `/api/relevamiento-capacitacion/completar` | Relevamiento |
| `/api/estadisticas/metricas-capacitaciones/resumen`, `comisiones-indec` | Ver métricas cursos |
| `/api/zona-gestion/uso-apps/personas` | Uso de apps |
| `/api/config/blanquear-password` | Blanquear password |
| `/api/config/gestionar-permisos` | Asignar roles (desde 2026-12-04 el POST exige `codigo`, ver abajo) |

La app se identifica con el User-Agent `SICaP-App/1.0 (Android; Mobile)`.

## Inscripciones y Editar comisiones

- Se muestran hasta 40 tarjetas. Con más de 700 resultados no se muestra la lista y se pide usar filtros.
- La app envía `maximo=700` a `/api/inscripciones/buscar` y `/api/comisiones/buscar`: el servidor corta ahí y no trae las filas de la base. Inscripciones controla además el largo en la app.

## Ver liquidaciones

- Como la versión móvil web: carga todo al entrar; filtros Docente, Año dictado, Año aprobación y Estado del expediente; Monto total, Aprobados, En trámite, Docentes y Expedientes.
- "Descargar informe": el PDF lo arma el servidor (`/api/app/ver-liquidaciones/informe`, con los filtros de la última búsqueda); la app lo guarda en su caché y lo abre en el visor de PDF del teléfono, que tiene su propio botón de compartir; si no hay visor, abre el menú de compartir de Android (`src/lib/compartir.ts`, con `expo-file-system`, `expo-intent-launcher` y `expo-sharing`, desde la versión 1.4.0).

## Ver métricas cursos

- Dos pestañas: **Resumen General** y **Comisiones INDEC**. Se eligen 1 o 2 años, sin ninguno cargado.
- Resumen: variación en Actividades, Comisiones, Inscripciones, Vacantes y Capacitados (no en Únicos).
- Comisiones INDEC: búsqueda por nombre de actividad (contiene, sin importar tildes), tarjetas de Actividades, Comisiones, Inscriptos y Capacitados, variación con 2 años y lista de comisiones (5 hasta tocar "Ver todas"). "Inscriptos" cuenta solo las inscripciones en estado Controlada.

## Asignar roles

- "Guardar roles" pide el **código de seguridad** (`CodigoSeguridad.tsx`, 6 números de la app autenticadora) y lo manda como `codigo` en el `POST`. Sin celular registrado, el servidor responde que se lo pida al administrador.
- Al **agregar** `USUARIO_PP_CAMPUS` a alguien cuya situación de revista no es `PLANTA PERMANENTE`, aparece un aviso (`Alert`) con "Cancelar" / "Asignar igual"; no bloquea. No se repite si la persona ya tenía el rol. Misma regla que la web (`useGestionarPermisos.ts` en `sicap-next`).
- `ADMIN_GESTION` y `SUPER_ADMIN` ya no llegan en la lista de roles: se asignan solo desde Supabase.
- Publicado por EAS Update (sin APK nuevo) el 2026-12-04; el aviso de Planta Permanente, pendiente de publicar.
