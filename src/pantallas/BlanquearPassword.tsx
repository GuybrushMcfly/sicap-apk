import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text } from "react-native";

import { BuscadorPersona } from "@/components/BuscadorPersona";
import { BotonIcono, Cargando, Mensaje } from "@/components/Controles";
import { Tarjeta } from "@/components/Tarjeta";
import type { Paleta } from "@/constants/colores";
import { mensajeDe, usePedir } from "@/hooks/usePedir";
import { useEstilos } from "@/hooks/useTema";
import { subtituloPersona } from "@/lib/personas";
import type { Persona } from "@/lib/personas";

export function BlanquearPassword() {
  const { styles } = useEstilos(crearEstilos);
  const pedir = usePedir();
  const [resultados, setResultados] = useState<Persona[] | null>(null);
  const [elegida, setElegida] = useState<Persona | null>(null);
  const [clave, setClave] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const reiniciar = () => {
    setResultados(null);
    setElegida(null);
    setClave(null);
    setError(null);
  };

  const buscar = async (termino: string) => {
    reiniciar();
    setOcupado(true);
    try {
      const datos = await pedir<Persona[]>(
        `/api/config/blanquear-password?termino=${encodeURIComponent(termino)}`,
        "Error al buscar"
      );
      setResultados(datos);
      // Un unico resultado se selecciona solo
      if (datos.length === 1) setElegida(datos[0]);
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setOcupado(false);
    }
  };

  const generar = async (persona: Persona) => {
    setOcupado(true);
    setError(null);
    try {
      // El servidor resuelve el destino solo por el CUIL
      const datos = await pedir<{ password: string }>("/api/config/blanquear-password", "Error al blanquear", {
        cuil: persona.cuil,
      });
      setClave(datos.password);
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setOcupado(false);
    }
  };

  const confirmar = (persona: Persona) =>
    Alert.alert(
      "¿Generar contraseña temporal?",
      `Se reemplaza la contraseña actual de ${persona.apellido_nombre}. ¿Querés continuar?`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Generar", onPress: () => generar(persona) },
      ]
    );

  const copiar = async () => {
    await Clipboard.setStringAsync(
      `Estimado/a:\n\nTu clave temporal de acceso es:\n\n${clave}\n\nSaludos cordiales.`
    );
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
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
              onPress={() => setElegida(p)}
            />
          ))}
        </>
      )}

      {elegida && !clave && (
        <>
          <Tarjeta
            tono={elegida.tiene_usuario ? "azul" : "rojo"}
            icono="account-outline"
            titulo={elegida.apellido_nombre}
            subtitulo={subtituloPersona(elegida)}
            datos={elegida.email ? [{ etiqueta: "Email", valor: elegida.email, ancho: true }] : []}
          />
          {!elegida.tiene_usuario ? (
            <Mensaje
              tipo="alerta"
              texto="Este agente no tiene usuario en el sistema. No se puede blanquear la contraseña."
            />
          ) : (
            <BotonIcono
              icono="key-variant"
              titulo="Generar contraseña temporal"
              onPress={() => confirmar(elegida)}
              deshabilitado={ocupado}
            />
          )}
          <BotonIcono secundario icono="magnify" titulo="Buscar a otra persona" onPress={reiniciar} />
        </>
      )}

      {elegida && clave && (
        <>
          <Tarjeta
            tono="verde"
            icono="check-circle-outline"
            titulo="Contraseña generada"
            subtitulo={elegida.apellido_nombre}
            estado="Clave temporal"
          >
            <Text selectable style={styles.clave}>
              {clave}
            </Text>
          </Tarjeta>
          <BotonIcono
            icono={copiado ? "check" : "content-copy"}
            titulo={copiado ? "Mensaje copiado" : "Copiar mensaje para el agente"}
            onPress={copiar}
          />
          <BotonIcono secundario icono="magnify" titulo="Nueva búsqueda" onPress={reiniciar} />
        </>
      )}
    </ScrollView>
  );
}

const crearEstilos = (c: Paleta) =>
  StyleSheet.create({
    contenido: { padding: 16, gap: 12, paddingBottom: 40 },
    clave: {
      borderRadius: 12,
      overflow: "hidden",
      padding: 16,
      backgroundColor: c.campo,
      color: c.texto,
      fontFamily: "monospace",
      fontSize: 28,
      fontWeight: "700",
      letterSpacing: 4,
      textAlign: "center",
    },
  });
