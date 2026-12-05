import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BuscadorPersona } from "@/components/BuscadorPersona";
import { CodigoSeguridad } from "@/components/CodigoSeguridad";
import { BotonIcono, Cargando, Mensaje } from "@/components/Controles";
import { Tarjeta } from "@/components/Tarjeta";
import type { Paleta } from "@/constants/colores";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { useEstilos } from "@/hooks/useTema";
import { subtituloPersona } from "@/lib/personas";
import type { Persona } from "@/lib/personas";

const API = "/api/config/gestionar-permisos";

// Rol de Campus para Planta Permanente y la situación de revista que le corresponde
const ROL_PP_CAMPUS = "USUARIO_PP_CAMPUS";
const SITUACION_PP = "PLANTA PERMANENTE";

interface Rol {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  asignado: boolean;
}

interface Permiso {
  app_nombre: string;
  modulo_nombre: string;
  accion_nombre: string;
}

// Permisos efectivos agrupados por modulo
function agrupar(permisos: Permiso[]) {
  const grupos = new Map<string, Set<string>>();
  for (const p of permisos) {
    const clave = `${p.app_nombre} · ${p.modulo_nombre}`;
    if (!grupos.has(clave)) grupos.set(clave, new Set());
    grupos.get(clave)!.add(p.accion_nombre);
  }
  return Array.from(grupos.entries()).sort((a, b) => a[0].localeCompare(b[0], "es"));
}

export function AsignarRoles() {
  const { styles } = useEstilos(crearEstilos);
  const pedir = usePedir();
  const [resultados, setResultados] = useState<Persona[] | null>(null);
  const [elegida, setElegida] = useState<Persona | null>(null);
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [roles, setRoles] = useState<Rol[]>([]);
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [permisos, setPermisos] = useState<Permiso[]>([]);
  const [permisosAbiertos, setPermisosAbiertos] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  // Guardar roles pide antes el código de la app autenticadora (igual que la web).
  const [pidiendoCodigo, setPidiendoCodigo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const limpiarPersona = () => {
    setElegida(null);
    setUsuarioId(null);
    setRoles([]);
    setMarcados(new Set());
    setPermisos([]);
    setPermisosAbiertos(false);
  };

  const reiniciar = () => {
    limpiarPersona();
    setResultados(null);
    setError(null);
  };

  const cargarPermisos = async (cuil: string) => {
    const datos = await pedir<Permiso[]>(
      `${API}?cuil=${encodeURIComponent(cuil)}&tipo=permisos`,
      "Error al obtener permisos"
    );
    setPermisos(datos);
  };

  const elegir = async (persona: Persona) => {
    limpiarPersona();
    setElegida(persona);
    setError(null);
    if (!persona.tiene_usuario) return;

    setOcupado(true);
    try {
      const datos = await pedir<{ usuario_id: string; roles: Rol[] }>(
        `${API}?cuil=${encodeURIComponent(persona.cuil)}&tipo=roles`,
        "Error al cargar roles"
      );
      setUsuarioId(datos.usuario_id);
      setRoles(datos.roles ?? []);
      setMarcados(new Set((datos.roles ?? []).filter((r) => r.asignado).map((r) => r.id)));
      await cargarPermisos(persona.cuil);
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setOcupado(false);
    }
  };

  const buscar = async (termino: string) => {
    reiniciar();
    setOcupado(true);
    try {
      const datos = await pedir<Persona[]>(`${API}?termino=${encodeURIComponent(termino)}`, "Error al buscar");
      setResultados(datos);
      setOcupado(false);
      // Un unico resultado se selecciona solo
      if (datos.length === 1) await elegir(datos[0]);
    } catch (e) {
      setError(mensajeDe(e));
      setOcupado(false);
    }
  };

  const hayCambios = roles.some((r) => r.asignado !== marcados.has(r.id));

  const alternar = (id: string) =>
    setMarcados((previos) => {
      const siguiente = new Set(previos);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });

  const guardar = () => {
    if (!usuarioId || !elegida) return;

    // Aviso (no bloquea): dar USUARIO_PP_CAMPUS a alguien que no es Planta Permanente.
    // Solo cuando el rol se está agregando, no en cada guardado posterior.
    const rolPP = roles.find((r) => r.codigo === ROL_PP_CAMPUS);
    const situacion = elegida.situacion_revista?.trim() || "sin dato";
    if (rolPP && !rolPP.asignado && marcados.has(rolPP.id) && situacion.toUpperCase() !== SITUACION_PP) {
      Alert.alert(
        "No es Planta Permanente",
        `Le estás asignando USUARIO_PP_CAMPUS, pero su situación de revista es: ${situacion}. ¿Querés asignarlo igual?`,
        [
          { text: "Cancelar", style: "cancel" },
          { text: "Asignar igual", onPress: () => setPidiendoCodigo(true) },
        ]
      );
      return;
    }
    setPidiendoCodigo(true);
  };

  // Devuelve un mensaje para la ventana del código (código incorrecto, etc.) o null si terminó.
  const confirmarConCodigo = async (codigo: string): Promise<string | null> => {
    if (!usuarioId || !elegida) return null;
    setGuardando(true);
    try {
      await pedir(API, "No se pudieron guardar los roles.", {
        usuario_id: usuarioId,
        roles: Array.from(marcados),
        codigo,
      });
      setPidiendoCodigo(false);
      setRoles((previos) => previos.map((r) => ({ ...r, asignado: marcados.has(r.id) })));
      Alert.alert("Roles actualizados", "Los roles se guardaron correctamente.");
      // Los permisos efectivos cambian con los roles
      await cargarPermisos(elegida.cuil).catch(() => {});
      return null;
    } catch (e) {
      // El error se muestra en la ventana: así se puede probar con otro código.
      return mensajeDe(e);
    } finally {
      setGuardando(false);
    }
  };

  const gestionable = !!elegida?.tiene_usuario && roles.length > 0;

  return (
    <View style={styles.pantalla}>
      <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        {!elegida && <BuscadorPersona onBuscar={buscar} cargando={ocupado} />}
        {ocupado && <Cargando />}
        {error && <Mensaje tipo="error" texto={error} />}

        {!elegida && resultados?.length === 0 && (
          <Mensaje texto="No se encontraron personas. Probá con otro nombre o CUIL." />
        )}

        {!elegida && resultados && resultados.length > 1 && (
          <>
            <Mensaje texto="Tocá a la persona correcta:" />
            {resultados.map((p) => (
              <Tarjeta
                key={p.cuil}
                tono={p.tiene_usuario ? "azul" : "gris"}
                icono="account-outline"
                titulo={p.apellido_nombre}
                subtitulo={subtituloPersona(p)}
                estado={p.tiene_usuario ? null : "Sin usuario"}
                onPress={() => elegir(p)}
              />
            ))}
          </>
        )}

        {elegida && (
          <>
            <Tarjeta
              tono={elegida.tiene_usuario ? "azul" : "rojo"}
              icono="account-outline"
              titulo={elegida.apellido_nombre}
              subtitulo={subtituloPersona(elegida)}
              datos={elegida.email ? [{ etiqueta: "Email", valor: elegida.email, ancho: true }] : []}
            >
              <BotonIcono secundario icono="magnify" titulo="Buscar a otra persona" onPress={reiniciar} />
            </Tarjeta>

            {!elegida.tiene_usuario && (
              <Mensaje
                tipo="alerta"
                texto="Esta persona no tiene usuario en el sistema. No se pueden gestionar roles."
              />
            )}

            {gestionable && (
              <>
                <View>
                  <Text style={styles.seccion}>ROLES</Text>
                  <Text style={styles.ayuda}>Tocá un rol para asignarlo o quitarlo.</Text>
                </View>
                {roles.map((r) => (
                  <Tarjeta
                    key={r.id}
                    tono="naranja"
                    titulo={r.nombre}
                    subtitulo={r.descripcion}
                    seleccionada={marcados.has(r.id)}
                    onPress={() => alternar(r.id)}
                  />
                ))}

                <Tarjeta
                  tono="gris"
                  titulo={`Permisos efectivos (${permisos.length})`}
                  expandida={permisosAbiertos}
                  onPress={() => setPermisosAbiertos((v) => !v)}
                >
                  {permisosAbiertos &&
                    (permisos.length === 0 ? (
                      <Text style={styles.ayuda}>Sin permisos asignados.</Text>
                    ) : (
                      agrupar(permisos).map(([modulo, acciones]) => (
                        <View key={modulo}>
                          <Text style={styles.seccion}>{modulo.toUpperCase()}</Text>
                          <Text style={styles.valor}>
                            {Array.from(acciones)
                              .sort((a, b) => a.localeCompare(b, "es"))
                              .join(" · ")}
                          </Text>
                        </View>
                      ))
                    ))}
                </Tarjeta>
              </>
            )}
          </>
        )}
      </ScrollView>

      <CodigoSeguridad
        visible={pidiendoCodigo}
        onCancelar={() => setPidiendoCodigo(false)}
        onConfirmar={confirmarConCodigo}
      />

      {gestionable && (
        <SafeAreaView edges={["bottom"]} style={styles.barra}>
          {hayCambios && <Text style={styles.pendiente}>Hay cambios sin guardar</Text>}
          <BotonIcono
            icono="content-save-outline"
            titulo={guardando ? "Guardando..." : "Guardar roles"}
            onPress={guardar}
            deshabilitado={guardando || !hayCambios}
          />
        </SafeAreaView>
      )}
    </View>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    pantalla: { flex: 1 },
    contenido: { padding: 16, gap: 12 },
    seccion: { color: c.textoSuave, fontSize: 12, fontWeight: "700", letterSpacing: 0.5 },
    ayuda: { color: c.textoSuave, fontSize: 13 },
    valor: { color: c.texto, fontSize: 14, lineHeight: 20 },
    barra: {
      gap: 8,
      padding: 12,
      borderTopWidth: 1,
      borderTopColor: c.borde,
      backgroundColor: c.superficie,
    },
    pendiente: { color: c.naranjaFuerte, fontSize: 12, fontWeight: "600", textAlign: "center" },
  });
