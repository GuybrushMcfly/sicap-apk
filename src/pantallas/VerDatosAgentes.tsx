import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { BuscadorPersona } from "@/components/BuscadorPersona";
import { BotonIcono, Cargando, Mensaje } from "@/components/Controles";
import { Tarjeta } from "@/components/Tarjeta";
import type { Paleta } from "@/constants/colores";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { useEstilos } from "@/hooks/useTema";
import { formatFecha, hoyArgentina } from "@/lib/fechas";
import type { Icono } from "@/lib/menu";

interface Agente {
  cuil: string;
  apellido_nombre: string;
  email: string | null;
  situacion_revista: string | null;
}

interface Ficha {
  datos_personales: Record<string, unknown> | null;
  inscripciones: {
    total: number;
    indec: number;
    inap: number;
    vacantes: number;
    tasa_vacantes: number;
    recientes: {
      nombre_actividad: string;
      comision: string | null;
      fecha_inscripcion: string | null;
      vacante: boolean | null;
    }[];
  };
  historial: {
    total: number;
    aprobadas: number;
    cursando: number;
    libres: number;
    ausentes: number;
    desaprobadas: number;
    tasa_aprobacion: number;
    ultimos_aprobados: {
      id_actividad: string | null;
      id_comision: string | null;
      organismo: string | null;
      nombre_actividad: string;
      fecha_hasta: string | null;
      creditos: number | null;
    }[];
  };
  equivalencias: {
    total: number;
    aprobadas: number;
    pendientes: number;
    rechazadas: number;
    creditos_reconocidos: number;
  };
  tramos: {
    total: number;
    activas: number;
    cerradas: number;
    postulacion_activa: {
      estado: string | null;
      anio: number | null;
      semestre: string | null;
      tramo_nuevo: string | null;
      tipo_puesto: string | null;
    } | null;
  };
  certificados: {
    total: number;
    entregados: number;
    pendientes: number;
    ultimo: {
      fecha_solicitud: string | null;
      estado: string | null;
      fecha_entrega: string | null;
      numero_gedo: string | null;
    } | null;
  };
}

function texto(v: unknown): string {
  return typeof v === "string" && v.trim() !== "" ? v : "—";
}

const fecha = (v: string | null) => formatFecha(v) || "—";

// "PEREZ, JUAN CARLOS" -> "PJ"
function iniciales(apellidoNombre: string): string {
  return apellidoNombre
    .split(",")
    .map((parte) => parte.trim().charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

// Años cumplidos a hoy en Argentina; las dos fechas son "AAAA-MM-DD"
function calcularEdad(nacimiento: unknown): number | null {
  if (typeof nacimiento !== "string" || !/^\d{4}-\d{2}-\d{2}/.test(nacimiento)) return null;
  const hoy = hoyArgentina();
  const falta = hoy.slice(5) < nacimiento.slice(5, 10) ? 1 : 0;
  return Number(hoy.slice(0, 4)) - Number(nacimiento.slice(0, 4)) - falta;
}

// Misma informacion que la version movil web
export function VerDatosAgentes() {
  const { styles } = useEstilos(crearEstilos);
  const pedir = usePedir();
  const [resultados, setResultados] = useState<Agente[] | null>(null);
  const [agente, setAgente] = useState<Agente | null>(null);
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [cargandoFicha, setCargandoFicha] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Descarta una ficha que llegue despues de cambiar de agente
  const cuilActual = useRef("");

  const reiniciar = () => {
    cuilActual.current = "";
    setResultados(null);
    setAgente(null);
    setFicha(null);
    setCargandoFicha(false);
    setError(null);
  };

  const elegir = async (a: Agente) => {
    cuilActual.current = a.cuil;
    setAgente(a);
    setFicha(null);
    setError(null);
    setCargandoFicha(true);
    try {
      const datos = await pedir<Ficha>(
        `/api/personal/ficha-agente?cuil=${encodeURIComponent(a.cuil)}`,
        "Error al cargar ficha"
      );
      if (cuilActual.current === a.cuil) setFicha(datos);
    } catch (e) {
      if (cuilActual.current === a.cuil) setError(mensajeDe(e));
    } finally {
      if (cuilActual.current === a.cuil) setCargandoFicha(false);
    }
  };

  const buscar = async (termino: string) => {
    reiniciar();
    setBuscando(true);
    try {
      const datos = await pedir<Agente[]>(
        `/api/personal/buscar?termino=${encodeURIComponent(termino)}`,
        "Error al buscar"
      );
      setResultados(datos);
      // Un unico resultado se muestra directo
      if (datos.length === 1) elegir(datos[0]);
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setBuscando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      {!agente && <BuscadorPersona onBuscar={buscar} cargando={buscando} />}
      {buscando && <Cargando />}
      {error && <Mensaje tipo="error" texto={error} />}
      {!agente && resultados?.length === 0 && <Mensaje texto="No se encontraron agentes con ese criterio." />}

      {!agente && resultados && resultados.length > 1 && (
        <>
          <Mensaje texto={`${resultados.length} coincidencias. Tocá al agente correcto:`} />
          {resultados.map((a) => (
            <Tarjeta
              key={a.cuil}
              tono="naranja"
              icono="account-outline"
              titulo={a.apellido_nombre}
              subtitulo={[a.cuil, a.situacion_revista].filter(Boolean).join(" · ")}
              onPress={() => elegir(a)}
            />
          ))}
        </>
      )}

      {agente && (
        <>
          <TarjetaAgente agente={agente} ficha={ficha} />

          {cargandoFicha && <Cargando />}
          {/* La key cierra las secciones al cambiar de agente */}
          {ficha && <Secciones key={agente.cuil} ficha={ficha} />}

          <BotonIcono icono="magnify" titulo="Buscar a otro agente" onPress={reiniciar} />
        </>
      )}
    </ScrollView>
  );
}

// Cabecera con iniciales, tres datos de carrera y los datos de contacto
function TarjetaAgente({ agente, ficha }: { agente: Agente; ficha: Ficha | null }) {
  const { colores, styles } = useEstilos(crearEstilos);
  const [copiado, setCopiado] = useState(false);

  const dp = ficha?.datos_personales;
  const nivelGrado = `${(dp?.nivel as string) ?? ""}${(dp?.grado as string) ?? ""}` || "—";
  const agrupamiento = texto(dp?.agrupamiento);
  const tramo = texto(dp?.tramo);
  const dependencia = texto(dp?.dependencia_simple);
  const dependenciaGeneral = texto(dp?.dependencia_general);
  const anios = calcularEdad(dp?.fecha_nacimiento);
  const edad = anios === null ? "—" : `${anios} años`;

  const copiar = async () => {
    await Clipboard.setStringAsync(
      [
        agente.apellido_nombre,
        `CUIL: ${agente.cuil}`,
        `Edad: ${edad}`,
        `Situación de revista: ${texto(agente.situacion_revista)}`,
        `Agrupamiento: ${agrupamiento}`,
        `Nivel / Grado: ${nivelGrado}`,
        `Tramo: ${tramo}`,
        `Email: ${texto(agente.email)}`,
        `Dependencia: ${dependencia}`,
        `Dependencia general: ${dependenciaGeneral}`,
      ].join("\n")
    );
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <View style={styles.ficha}>
      <View style={styles.encabezado}>
        <View style={styles.avatar}>
          <Text style={styles.avatarTexto}>{iniciales(agente.apellido_nombre)}</Text>
        </View>
        <View style={styles.textos}>
          <Text style={styles.nombre}>{agente.apellido_nombre}</Text>
          <Text style={styles.cuil}>CUIL {agente.cuil}</Text>
        </View>
        {/* Se copia recien cuando llego la ficha, para no copiar campos vacios */}
        {ficha && (
          <Pressable onPress={copiar} hitSlop={8} style={styles.copiar} accessibilityLabel="Copiar información">
            <MaterialCommunityIcons
              name={copiado ? "check" : "content-copy"}
              size={18}
              color={colores.oscuroSobreNaranja}
            />
          </Pressable>
        )}
      </View>

      <View style={styles.carrera}>
        {[
          ["Nivel / Grado", nivelGrado],
          ["Tramo", tramo],
          ["Agrupamiento", agrupamiento],
        ].map(([etiqueta, valor], i) => (
          <View key={etiqueta} style={[styles.carreraDato, i > 0 && styles.carreraDivision]}>
            <Text style={styles.carreraValor}>{valor}</Text>
            <Text style={styles.carreraEtiqueta}>{etiqueta.toUpperCase()}</Text>
          </View>
        ))}
      </View>

      <Contacto icono="briefcase-outline" etiqueta="Situación de revista">
        <Text style={styles.contactoValor}>{texto(agente.situacion_revista)}</Text>
      </Contacto>
      <Contacto icono="cake-variant-outline" etiqueta="Edad">
        <Text style={styles.contactoValor}>{edad}</Text>
      </Contacto>
      <Contacto icono="email-outline" etiqueta="Email">
        {agente.email ? (
          <Text
            style={[styles.contactoValor, styles.enlace]}
            accessibilityRole="link"
            onPress={() => {
              // Sin una app de correo no hay donde abrirlo: queda el boton copiar
              Linking.openURL(`mailto:${agente.email}`).catch(() => {});
            }}
          >
            {agente.email}
          </Text>
        ) : (
          <Text style={styles.contactoValor}>—</Text>
        )}
      </Contacto>
      <Contacto icono="office-building-outline" etiqueta="Dependencia">
        <Text style={styles.contactoValor}>{dependencia}</Text>
        {dependenciaGeneral !== "—" && dependenciaGeneral !== dependencia ? (
          <Text style={styles.itemDetalle}>{dependenciaGeneral}</Text>
        ) : null}
      </Contacto>
    </View>
  );
}

function Contacto({ icono, etiqueta, children }: { icono: Icono; etiqueta: string; children: ReactNode }) {
  const { colores, styles } = useEstilos(crearEstilos);
  return (
    <View style={styles.contacto}>
      <MaterialCommunityIcons name={icono} size={22} color={colores.naranja} />
      <View style={styles.textos}>
        <Text style={styles.carreraEtiqueta}>{etiqueta.toUpperCase()}</Text>
        {children}
      </View>
    </View>
  );
}

function Secciones({ ficha }: { ficha: Ficha }) {
  const { styles } = useEstilos(crearEstilos);
  const { inscripciones, historial, equivalencias, tramos, certificados } = ficha;
  const postulacion = tramos.postulacion_activa;
  const ultimo = certificados.ultimo;

  return (
    <>
      <Seccion
        icono="clipboard-list-outline"
        titulo="Inscripciones"
        resumen={`Vacantes: ${inscripciones.vacantes}`}
        total={inscripciones.total}
      >
        <Numeros
          datos={[
            ["INDEC", inscripciones.indec],
            ["INAP", inscripciones.inap],
            ["Vacantes", inscripciones.vacantes],
            ["Tasa vacantes", `${inscripciones.tasa_vacantes}%`],
          ]}
        />
        {inscripciones.recientes.length > 0 && <Subtitulo texto="Últimas inscripciones" />}
        {inscripciones.recientes.map((r, i) => (
          <View key={i} style={styles.item}>
            <Text style={styles.itemTitulo}>{r.nombre_actividad}</Text>
            <Text style={styles.itemDetalle}>
              {texto(r.comision)} · {fecha(r.fecha_inscripcion)}
            </Text>
            <Text style={[styles.vacante, r.vacante ? styles.conVacante : null]}>
              {r.vacante ? "Con vacante" : "Sin vacante"}
            </Text>
          </View>
        ))}
      </Seccion>

      <Seccion
        icono="book-open-outline"
        titulo="Historial de capacitaciones"
        resumen={`Aprobadas: ${historial.aprobadas}`}
        total={historial.total}
      >
        <Numeros
          datos={[
            ["Aprobadas", historial.aprobadas],
            ["Cursando", historial.cursando],
            ["Libres", historial.libres],
            ["Ausentes", historial.ausentes],
            ["Desaprobadas", historial.desaprobadas],
            ["Tasa aprob.", `${historial.tasa_aprobacion}%`],
          ]}
        />
        {historial.ultimos_aprobados.length > 0 && <Subtitulo texto="Últimos aprobados" />}
        {historial.ultimos_aprobados.map((u, i) => (
          <View key={i} style={styles.item}>
            <Text style={styles.itemTitulo}>{u.nombre_actividad}</Text>
            <Text style={styles.itemDetalle}>
              {[u.id_actividad, u.id_comision, u.organismo].filter(Boolean).join(" · ")}
            </Text>
            <Text style={styles.itemDetalle}>
              Hasta {fecha(u.fecha_hasta)} · Créditos: {u.creditos ?? "—"}
            </Text>
          </View>
        ))}
      </Seccion>

      <Seccion
        icono="repeat"
        titulo="Equivalencias"
        resumen={`Créditos reconocidos: ${equivalencias.creditos_reconocidos}`}
        total={equivalencias.total}
      >
        <Numeros
          datos={[
            ["Aprobadas", equivalencias.aprobadas],
            ["Pendientes", equivalencias.pendientes],
            ["Rechazadas / Anuladas", equivalencias.rechazadas],
            ["Créditos reconocidos", equivalencias.creditos_reconocidos],
          ]}
        />
      </Seccion>

      <Seccion
        icono="file-account-outline"
        titulo="Tramos / Postulaciones"
        resumen={`Activas: ${tramos.activas}`}
        total={tramos.total}
      >
        <Numeros
          datos={[
            ["Activas", tramos.activas],
            ["Cerradas", tramos.cerradas],
          ]}
        />
        {postulacion && (
          <>
            <Subtitulo texto="Postulación activa" />
            <Numeros
              datos={[
                ["Estado", texto(postulacion.estado)],
                ["Año", postulacion.anio ?? "—"],
                ["Semestre", texto(postulacion.semestre)],
                ["Tramo nuevo", texto(postulacion.tramo_nuevo)],
                ["Tipo puesto", texto(postulacion.tipo_puesto)],
              ]}
            />
          </>
        )}
      </Seccion>

      <Seccion
        icono="medal-outline"
        titulo="Certificados"
        resumen={`Pendientes: ${certificados.pendientes}`}
        total={certificados.total}
      >
        <Numeros
          datos={[
            ["Entregados", certificados.entregados],
            ["Pendientes", certificados.pendientes],
          ]}
        />
        {ultimo && (
          <>
            <Subtitulo texto="Último certificado" />
            <Numeros
              datos={[
                ["Solicitud", fecha(ultimo.fecha_solicitud)],
                ["Estado", texto(ultimo.estado)],
                ["Entrega", fecha(ultimo.fecha_entrega)],
                ["N° GEDO", texto(ultimo.numero_gedo)],
              ]}
            />
          </>
        )}
      </Seccion>
    </>
  );
}

interface PropsSeccion {
  icono: Icono;
  titulo: string;
  resumen: string;
  total: number;
  children: ReactNode;
}

// Fila con icono, titulo, resumen y total. Al tocarla muestra el detalle; sin registros no se abre
function Seccion({ icono, titulo, resumen, total, children }: PropsSeccion) {
  const { colores, styles } = useEstilos(crearEstilos);
  const [abierta, setAbierta] = useState(false);
  const conDatos = total > 0;

  return (
    <View style={styles.seccion}>
      <Pressable
        onPress={() => setAbierta((v) => !v)}
        disabled={!conDatos}
        android_ripple={{ color: colores.onda }}
        accessibilityState={{ expanded: abierta }}
        style={styles.cabecera}
      >
        <View style={styles.circulo}>
          <MaterialCommunityIcons name={icono} size={22} color={colores.oscuroSobreNaranja} />
        </View>
        <View style={styles.textos}>
          <Text style={styles.titulo}>{titulo}</Text>
          <Text style={styles.resumen}>{conDatos ? resumen : "Sin registros"}</Text>
        </View>
        <Text style={[styles.total, !conDatos && styles.totalVacio]}>{total}</Text>
        <View style={styles.flecha}>
          {conDatos && (
            <MaterialCommunityIcons
              name={abierta ? "chevron-up" : "chevron-down"}
              size={24}
              color={colores.textoSuave}
            />
          )}
        </View>
      </Pressable>
      {abierta && conDatos && <View style={styles.detalle}>{children}</View>}
    </View>
  );
}

function Numeros({ datos }: { datos: [string, string | number][] }) {
  const { styles } = useEstilos(crearEstilos);
  return (
    <>
      {datos.map(([etiqueta, valor]) => (
        <View key={etiqueta} style={styles.numeroFila}>
          <Text style={styles.numeroEtiqueta}>{etiqueta}</Text>
          <Text style={styles.numeroValor}>{valor}</Text>
        </View>
      ))}
    </>
  );
}

function Subtitulo({ texto: titulo }: { texto: string }) {
  const { styles } = useEstilos(crearEstilos);
  return <Text style={styles.subtitulo}>{titulo.toUpperCase()}</Text>;
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    contenido: { padding: 16, gap: 14, paddingBottom: 40 },
    ficha: { borderRadius: 16, overflow: "hidden", elevation: 1, backgroundColor: c.superficie },
    encabezado: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 16,
      backgroundColor: c.naranja,
      backgroundImage: c.degradadoNaranja,
    },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.sobreNaranja,
    },
    avatarTexto: { color: c.oscuroSobreNaranja, fontSize: 16, fontWeight: "800" },
    nombre: { color: c.oscuroSobreNaranja, fontSize: 18, fontWeight: "700" },
    cuil: { color: c.oscuroSobreNaranja, fontSize: 14 },
    copiar: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(255,255,255,0.30)",
    },
    carrera: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: c.borde },
    carreraDato: { flex: 1, alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 12 },
    carreraDivision: { borderLeftWidth: 1, borderLeftColor: c.borde },
    carreraValor: { color: c.texto, fontSize: 14, fontWeight: "700", textAlign: "center" },
    carreraEtiqueta: { color: c.textoSuave, fontSize: 11, fontWeight: "700", letterSpacing: 0.5 },
    contacto: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
    contactoValor: { color: c.texto, fontSize: 14, fontWeight: "500" },
    enlace: { color: c.naranjaFuerte, textDecorationLine: "underline" },
    seccion: { borderRadius: 16, overflow: "hidden", elevation: 1, backgroundColor: c.superficie },
    cabecera: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
    circulo: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.naranja,
    },
    textos: { flex: 1, gap: 2 },
    titulo: { color: c.texto, fontSize: 16, fontWeight: "700" },
    resumen: { color: c.textoSuave, fontSize: 13 },
    total: { color: c.texto, fontSize: 28, fontWeight: "800" },
    totalVacio: { color: c.textoTenue },
    flecha: { width: 24 },
    detalle: { borderTopWidth: 1, borderTopColor: c.borde },
    numeroFila: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    numeroEtiqueta: { color: c.textoMedio, fontSize: 14 },
    numeroValor: { flexShrink: 1, color: c.texto, fontSize: 15, fontWeight: "700", textAlign: "right" },
    subtitulo: {
      color: c.textoSuave,
      fontSize: 12,
      fontWeight: "700",
      letterSpacing: 0.5,
      paddingHorizontal: 16,
      paddingVertical: 8,
      backgroundColor: c.campo,
    },
    item: { gap: 2, paddingHorizontal: 16, paddingVertical: 10 },
    itemTitulo: { color: c.texto, fontSize: 14, fontWeight: "700" },
    itemDetalle: { color: c.textoSuave, fontSize: 13 },
    vacante: {
      alignSelf: "flex-start",
      marginTop: 4,
      borderRadius: 12,
      overflow: "hidden",
      paddingHorizontal: 10,
      paddingVertical: 3,
      fontSize: 12,
      fontWeight: "700",
      color: c.tonos.gris.icono,
      backgroundColor: c.tonos.gris.fondo,
    },
    conVacante: { color: c.tonos.verde.icono, backgroundColor: c.tonos.verde.fondo },
  });
