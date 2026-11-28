import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import { URGENCIAS, ESTADOS_TAREA, TIPOS_TAREA, ORDEN_URGENCIAS, ORDEN_ESTADOS_TAREA } from "../../../config/tareas";
import { TIPO_LABELS } from "../../../config/deviceSchemas";
import { theme } from "../../../config/theme";
import { textoAsignacion } from "../textoAsignacion";
import { formatearFecha, formatearFechaHora } from "../../../utils/fechas";

// Documento PDF "Orden de Trabajo / Reporte de Tareas".
// Paleta de la app (config/theme.js): banda slate + acento teal; las
// urgencias usan los mismos colores que el tablero.
// Fuente Helvetica integrada (soporta acentos y ñ, sin descargar fuentes).

const c = {
  banda: theme.primary,
  acento: theme.accent,
  acentoSuave: "#CCFBF1",
  texto: theme.textPrimary,
  suave: theme.textSecondary,
  borde: theme.border,
  fondo: "#F8FAFC",
};

const s = StyleSheet.create({
  pagina: { paddingTop: 96, paddingBottom: 54, paddingHorizontal: 36, fontFamily: "Helvetica", fontSize: 9.5, color: c.texto, lineHeight: 1.35 },
  encabezado: { position: "absolute", top: 0, left: 0, right: 0, height: 74, backgroundColor: c.banda, paddingHorizontal: 36, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  marcaFila: { flexDirection: "row", alignItems: "center" },
  logo: { width: 30, height: 30, marginRight: 10 },
  institucion: { color: "#FFFFFF", fontSize: 13, fontFamily: "Helvetica-Bold" },
  subInstitucion: { color: c.acentoSuave, fontSize: 8, letterSpacing: 0.6, marginTop: 2 },
  encDerecha: { alignItems: "flex-end" },
  encTitulo: { color: "#FFFFFF", fontSize: 11, fontFamily: "Helvetica-Bold" },
  encDato: { color: "#CBD5E1", fontSize: 8, marginTop: 2 },
  franjaAcento: { position: "absolute", top: 74, left: 0, right: 0, height: 3, backgroundColor: c.acento },

  // Página carta = 792pt de alto; se ancla desde arriba (bottom no se respeta en elementos fixed).
  pie: { position: "absolute", top: 752, left: 36, right: 36, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: c.suave, borderTopWidth: 0.5, borderTopColor: c.borde, paddingTop: 6 },

  bloqueFiltro: { backgroundColor: c.fondo, borderWidth: 0.5, borderColor: c.borde, borderRadius: 4, padding: 10, marginBottom: 12, flexDirection: "row", justifyContent: "space-between" },
  etiqueta: { fontSize: 7.5, color: c.suave, textTransform: "uppercase", letterSpacing: 0.5 },
  valor: { fontSize: 10, fontFamily: "Helvetica-Bold", marginTop: 2 },

  resumen: { flexDirection: "row", marginBottom: 14 },
  resumenCaja: { flex: 1, borderWidth: 0.5, borderColor: c.borde, borderRadius: 4, padding: 8, marginRight: 6, alignItems: "center" },
  resumenNumero: { fontSize: 15, fontFamily: "Helvetica-Bold" },
  resumenTexto: { fontSize: 7.5, color: c.suave, marginTop: 2, textTransform: "uppercase" },

  seccionTitulo: { fontSize: 11, fontFamily: "Helvetica-Bold", color: c.banda, marginBottom: 8, marginTop: 4, paddingBottom: 4, borderBottomWidth: 1.5, borderBottomColor: c.acento },

  tarea: { borderWidth: 0.5, borderColor: c.borde, borderRadius: 4, marginBottom: 10, overflow: "hidden" },
  tareaCabecera: { flexDirection: "row", alignItems: "center", paddingVertical: 6, paddingHorizontal: 10, backgroundColor: c.fondo, borderBottomWidth: 0.5, borderBottomColor: c.borde },
  tareaNumero: { fontFamily: "Helvetica-Bold", color: c.acento, marginRight: 8, fontSize: 10 },
  tareaTitulo: { fontFamily: "Helvetica-Bold", fontSize: 10.5, flex: 1 },
  badge: { fontSize: 7, fontFamily: "Helvetica-Bold", paddingVertical: 2, paddingHorizontal: 6, borderRadius: 8, marginLeft: 6, textTransform: "uppercase" },
  tareaCuerpo: { paddingVertical: 8, paddingHorizontal: 10 },
  fila: { flexDirection: "row", marginBottom: 6 },
  celda: { flex: 1, paddingRight: 8 },
  descripcion: { marginTop: 2, marginBottom: 6, color: c.texto },
  lista: { marginTop: 2 },
  item: { flexDirection: "row", marginBottom: 1.5 },
  vineta: { width: 8, color: c.acento },
  sinAsignar: { color: "#C2410C", fontFamily: "Helvetica-Bold" },
  cierre: { marginTop: 4, padding: 6, backgroundColor: "#F0FDF4", borderRadius: 3, color: "#15803D", fontSize: 8.5 },
  firma: { flexDirection: "row", marginTop: 10 },
  lineaFirma: { flex: 1, borderTopWidth: 0.5, borderTopColor: c.suave, marginRight: 16, paddingTop: 3, fontSize: 7.5, color: c.suave },

  anexoTarea: { marginBottom: 14 },
  anexoTitulo: { fontFamily: "Helvetica-Bold", fontSize: 10, marginBottom: 6 },
  rejilla: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4 },
  fotoCaja: { width: "50%", paddingHorizontal: 4, marginBottom: 8 },
  foto: { width: "100%", height: 190, objectFit: "contain", backgroundColor: c.fondo, borderWidth: 0.5, borderColor: c.borde },
  fotoFalta: { width: "100%", height: 190, backgroundColor: c.fondo, borderWidth: 0.5, borderColor: c.borde, alignItems: "center", justifyContent: "center", color: c.suave },
  fotoPie: { fontSize: 7, color: c.suave, marginTop: 2 },
  vacio: { textAlign: "center", color: c.suave, padding: 30 },
});

function Badge({ texto, color, fondo }) {
  return <Text style={[s.badge, { color, backgroundColor: fondo }]}>{texto}</Text>;
}

function Lista({ items }) {
  return (
    <View style={s.lista}>
      {items.map((t, i) => (
        <View key={i} style={s.item}>
          <Text style={s.vineta}>•</Text>
          <Text style={{ flex: 1 }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

function FichaTarea({ tarea, numero, nombreZona, tieneAnexo }) {
  const u = URGENCIAS[tarea.urgencia] ?? URGENCIAS.media;
  const e = ESTADOS_TAREA[tarea.estado];
  const sinAsignar = !tarea.asignacion || tarea.asignacion.modo === "sin_asignar";
  const activos = (tarea.dispositivosResumen ?? []).map(
    (d) => `${d.nombre} · ${TIPO_LABELS[d.tipo] ?? d.tipo ?? "—"}${d.zonaId ? ` · ${nombreZona(d.zonaId)}` : ""}`
  );
  const docs = (tarea.analisisResumen ?? []).map((a) => a.titulo);

  return (
    <View style={[s.tarea, { borderLeftWidth: 3, borderLeftColor: u.color }]} wrap={false}>
      <View style={s.tareaCabecera}>
        <Text style={s.tareaNumero}>OT-{String(numero).padStart(2, "0")}</Text>
        <Text style={s.tareaTitulo}>{tarea.titulo}</Text>
        <Badge texto={u.label} color={u.color} fondo={u.fondo} />
        <Badge texto={e?.label ?? tarea.estado} color={e?.color ?? c.suave} fondo="#F1F5F9" />
      </View>
      <View style={s.tareaCuerpo}>
        <View style={s.fila}>
          <View style={s.celda}>
            <Text style={s.etiqueta}>Fecha programada</Text>
            <Text style={{ marginTop: 1 }}>{formatearFecha(tarea.fechaProgramada, { dateStyle: "full" })}</Text>
          </View>
          <View style={s.celda}>
            <Text style={s.etiqueta}>Tipo</Text>
            <Text style={{ marginTop: 1 }}>{TIPOS_TAREA[tarea.tipo]?.label ?? tarea.tipo}</Text>
          </View>
          <View style={[s.celda, { flex: 1.4 }]}>
            <Text style={s.etiqueta}>Responsable(s)</Text>
            <Text style={[{ marginTop: 1 }, sinAsignar ? s.sinAsignar : null]}>{textoAsignacion(tarea)}</Text>
          </View>
        </View>

        <Text style={s.etiqueta}>Descripción técnica</Text>
        <Text style={s.descripcion}>{tarea.descripcion?.trim() || "Sin descripción."}</Text>

        <View style={s.fila}>
          <View style={s.celda}>
            <Text style={s.etiqueta}>Activos eléctricos vinculados</Text>
            {activos.length ? <Lista items={activos} /> : <Text style={{ color: c.suave, marginTop: 1 }}>Ninguno</Text>}
          </View>
          <View style={s.celda}>
            <Text style={s.etiqueta}>Análisis de Riesgos DC-85</Text>
            {docs.length ? <Lista items={docs} /> : <Text style={{ color: c.suave, marginTop: 1 }}>Ninguno</Text>}
          </View>
        </View>

        {tarea.fotos?.length > 0 && (
          <Text style={{ fontSize: 8, color: c.suave }}>
            Evidencia fotográfica: {tarea.fotos.length} foto(s){tieneAnexo ? ` · ver Anexo OT-${String(numero).padStart(2, "0")}` : ""}
          </Text>
        )}

        {tarea.estado === "completada" ? (
          <Text style={s.cierre}>
            Completada el {formatearFechaHora(tarea.completadaEn)} por {tarea.completadaPor?.nombre ?? "—"}
            {tarea.notasCierre ? `. Notas: ${tarea.notasCierre}` : ""}
          </Text>
        ) : (
          <View style={s.firma}>
            <Text style={s.lineaFirma}>Ejecutó (nombre y firma)</Text>
            <Text style={s.lineaFirma}>Fecha de ejecución</Text>
            <Text style={[s.lineaFirma, { marginRight: 0 }]}>Vo. Bo. supervisor</Text>
          </View>
        )}
      </View>
    </View>
  );
}

// Encabezado institucional y pie con paginación, repetidos en cada página.
function Marco({ logo, fechaEmision, emitidoPor, filtro }) {
  return (
    <>
      <View style={s.encabezado} fixed>
        <View style={s.marcaFila}>
          {logo && <Image src={logo} style={s.logo} />}
          <View>
            <Text style={s.institucion}>SDA - Mantenimiento Eléctrico</Text>
            <Text style={s.subInstitucion}>SALÓN DE ASAMBLEAS · ELECTRIC ASSETS</Text>
          </View>
        </View>
        <View style={s.encDerecha}>
          <Text style={s.encTitulo}>Orden de Trabajo</Text>
          <Text style={s.encDato}>Emitida: {fechaEmision}</Text>
        </View>
      </View>
      <View style={s.franjaAcento} fixed />
      <View style={s.pie} fixed>
        <Text>Emitido por {emitidoPor} · {filtro}</Text>
        <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
      </View>
    </>
  );
}

export default function OrdenTrabajoPDF({ tareas, filtro, emitidoPor, fechaEmision, zonas, fotos, logo, incluirAnexo }) {
  const nombresZona = new Map(zonas.map((z) => [z.id, z.nombre]));
  const nombreZona = (id) => nombresZona.get(id) ?? id;

  const ordenadas = [...tareas].sort(
    (a, b) =>
      ORDEN_ESTADOS_TAREA.indexOf(a.estado) - ORDEN_ESTADOS_TAREA.indexOf(b.estado) ||
      ORDEN_URGENCIAS.indexOf(a.urgencia) - ORDEN_URGENCIAS.indexOf(b.urgencia) ||
      (a.fechaProgramada?.toMillis?.() ?? 0) - (b.fechaProgramada?.toMillis?.() ?? 0)
  );
  const conFotos = incluirAnexo ? ordenadas.map((t, i) => ({ t, n: i + 1 })).filter(({ t }) => t.fotos?.length) : [];

  const porUrgencia = ORDEN_URGENCIAS.map((u) => ({ u, n: tareas.filter((t) => t.urgencia === u).length }));
  const sinAsignar = tareas.filter((t) => !t.asignacion || t.asignacion.modo === "sin_asignar").length;

  const marco = { logo, fechaEmision, emitidoPor, filtro };

  return (
    <Document title={`Orden de Trabajo - ${filtro}`} author="SDA - Mantenimiento Eléctrico" subject="Orden de trabajo de mantenimiento" language="es-MX">
      <Page size="LETTER" style={s.pagina}>
        <Marco {...marco} />
        <View style={s.bloqueFiltro}>
          <View>
            <Text style={s.etiqueta}>Rango / filtro del reporte</Text>
            <Text style={s.valor}>{filtro}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.etiqueta}>Fecha de emisión</Text>
            <Text style={s.valor}>{fechaEmision}</Text>
          </View>
        </View>

        <View style={s.resumen}>
          <View style={s.resumenCaja}>
            <Text style={[s.resumenNumero, { color: c.banda }]}>{tareas.length}</Text>
            <Text style={s.resumenTexto}>Tareas</Text>
          </View>
          {porUrgencia.map(({ u, n }) => (
            <View key={u} style={s.resumenCaja}>
              <Text style={[s.resumenNumero, { color: URGENCIAS[u].color }]}>{n}</Text>
              <Text style={s.resumenTexto}>{URGENCIAS[u].label}</Text>
            </View>
          ))}
          <View style={[s.resumenCaja, { marginRight: 0 }]}>
            <Text style={[s.resumenNumero, { color: "#C2410C" }]}>{sinAsignar}</Text>
            <Text style={s.resumenTexto}>Sin asignar</Text>
          </View>
        </View>

        <Text style={s.seccionTitulo}>Tareas a realizar</Text>
        {ordenadas.length === 0 && <Text style={s.vacio}>No hay tareas para el filtro seleccionado.</Text>}
        {ordenadas.map((t, i) => (
          <FichaTarea key={t.id} tarea={t} numero={i + 1} nombreZona={nombreZona} tieneAnexo={incluirAnexo} />
        ))}
      </Page>

      {conFotos.length > 0 && (
        <Page size="LETTER" style={s.pagina}>
          <Marco {...marco} />
          <Text style={s.seccionTitulo}>Anexo fotográfico</Text>
          <Text style={{ fontSize: 8.5, color: c.suave, marginBottom: 10 }}>
            Evidencia del daño o falla registrada antes de intervenir, para que el personal técnico la revise antes de acudir a campo.
          </Text>
          {conFotos.map(({ t, n }) => (
            <View key={t.id} style={s.anexoTarea}>
              <Text style={s.anexoTitulo} minPresenceAhead={200}>
                Anexo OT-{String(n).padStart(2, "0")} · {t.titulo}
              </Text>
              <View style={s.rejilla}>
                {t.fotos.map((f, j) => (
                  <View key={f.path} style={s.fotoCaja} wrap={false}>
                    {fotos.get(f.path) ? (
                      <Image src={fotos.get(f.path)} style={s.foto} />
                    ) : (
                      <View style={s.fotoFalta}>
                        <Text>Foto no disponible</Text>
                      </View>
                    )}
                    <Text style={s.fotoPie}>
                      Foto {j + 1} · {f.subidaPorNombre ?? "—"} · {formatearFechaHora(f.subidaEn)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </Page>
      )}
    </Document>
  );
}
