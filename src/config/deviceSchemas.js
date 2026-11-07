export const TIPOS_DISPOSITIVO = [
  "luminaria_fluorescente_2x32",
  "luminaria_led",
  "luminaria_spot",
  "luminaria_bracket",
  "luminaria_abanico",
  "esfera_suburbana_reflector",
  "planta_emergencia",
  "subestacion",
  "acometida",
  "contacto_apagador",
  "tablero",
  "fotocelda",
];

export const TIPO_LABELS = {
  luminaria_fluorescente_2x32: "Luminaria fluorescente 2x32",
  luminaria_led: "Luminaria LED",
  luminaria_spot: "Luminaria spot",
  luminaria_bracket: "Luminaria bracket",
  luminaria_abanico: "Luminaria de abanico",
  esfera_suburbana_reflector: "Esfera / suburbana / reflector",
  planta_emergencia: "Planta de emergencia",
  subestacion: "Subestación",
  acometida: "Acometida",
  contacto_apagador: "Contacto / apagador",
  tablero: "Tablero",
  fotocelda: "Fotocelda",
};

// "Estado" (condición general) ya existe como estadoActual a nivel del
// dispositivo (ver src/config/estados.js) y alimenta el color del marcador
// en el mapa — por eso no se repite dentro de las características de cada
// tipo, aunque el usuario lo haya mencionado campo por campo.
//
// Tipo de campo "list": una lista de sub-registros con su propio esquema
// (itemSchema) — hoy solo lo usan las pastillas dentro de un tablero.
//
// vinculadoAReporte: true — al llenar un reporte de mantenimiento, este
// campo aparece como casilla opcional para actualizarlo a la fecha del
// reporte (así "fecha de último mantenimiento" no se desincroniza del
// historial real). No se marca en campos de fecha de instalación (esas
// son fijas, no recurrentes).
export const deviceSchemas = {
  luminaria_fluorescente_2x32: [
    { key: "definicion", label: "Definición", type: "text" },
    { key: "linea", label: "Línea", type: "text" },
    { key: "cantidadTubosEnLinea", label: "Cantidad de tubos en línea", type: "number" },
    { key: "tipoAlimentacion", label: "Tipo de alimentación", type: "text" },
    { key: "tipoLuminaria", label: "Tipo de luminaria", type: "text" },
    { key: "tipoArranque", label: "Tipo de arranque", type: "text" },
    { key: "tipoClavija", label: "Tipo de clavija", type: "text" },
    { key: "tipoBase", label: "Tipo de base", type: "text" },
    { key: "fechaUltimoMantenimiento", label: "Fecha último mantenimiento", type: "date", vinculadoAReporte: true },
    { key: "ultimoCambioEquipo", label: "Último cambio de equipo", type: "date", vinculadoAReporte: true },
    { key: "observaciones", label: "Observaciones", type: "text" },
  ],

  luminaria_led: [
    {
      key: "tipo",
      label: "Tipo",
      type: "select",
      options: [
        "60x60 balastro electrónico multivoltaje",
        "Empotrable redondo 30cm diámetro balastro multivoltaje",
        "Tubo fluorescente 32W",
        "Empotrable redondo 10cm diámetro balastro multivoltaje",
        "Regleta 1.22m",
        "Regleta 60cm",
        "Regleta 30cm",
      ],
    },
    { key: "fechaInstalacion", label: "Fecha de instalación", type: "date" },
    { key: "ultimoReemplazo", label: "Último reemplazo", type: "date", vinculadoAReporte: true },
    { key: "fechaMantenimiento", label: "Fecha de mantenimiento", type: "date", vinculadoAReporte: true },
    { key: "observaciones", label: "Observaciones", type: "text" },
  ],

  luminaria_spot: [
    { key: "tipo", label: "Tipo", type: "select", options: ["Metálico", "Plástico"] },
    { key: "tipoBase", label: "Tipo de base", type: "select", options: ["Base cerámica E27", "Foco normal"] },
    { key: "tipoClavija", label: "Tipo de clavija", type: "text" },
    { key: "fechaInstalacion", label: "Fecha de instalación", type: "date" },
    { key: "ultimoMantenimiento", label: "Último mantenimiento", type: "date", vinculadoAReporte: true },
    { key: "ultimoReemplazo", label: "Último reemplazo", type: "date", vinculadoAReporte: true },
  ],

  luminaria_bracket: [
    { key: "base", label: "Base", type: "text" },
    { key: "tipoBracket", label: "Tipo de bracket", type: "text" },
    { key: "foco", label: "Foco", type: "select", options: ["Convencional", "LED"] },
    { key: "fechaInstalacion", label: "Fecha de instalación", type: "date" },
    { key: "ultimoMantenimiento", label: "Último mantenimiento", type: "date", vinculadoAReporte: true },
    { key: "ultimoReemplazo", label: "Último reemplazo", type: "date", vinculadoAReporte: true },
  ],

  luminaria_abanico: [
    { key: "definicion", label: "Definición", type: "text" },
    { key: "linea", label: "Línea", type: "text" },
    { key: "tipoAlimentacion", label: "Tipo de alimentación", type: "text" },
    { key: "tieneApagador", label: "Tiene apagador propio", type: "boolean" },
    { key: "tipoFoco", label: "Tipo de foco", type: "select", options: ["Fluorescente", "Convencional", "LED"] },
    { key: "cantidadLuminarias", label: "Cantidad de luminarias", type: "number" },
    { key: "tipoBase", label: "Tipo de base", type: "select", options: ["E27", "LED"] },
    { key: "fechaInstalacion", label: "Fecha de instalación", type: "date" },
    { key: "ultimoMantenimiento", label: "Último mantenimiento", type: "date", vinculadoAReporte: true },
    { key: "ultimoReemplazo", label: "Último reemplazo", type: "date", vinculadoAReporte: true },
    { key: "observaciones", label: "Observaciones", type: "text" },
  ],

  esfera_suburbana_reflector: [
    { key: "base", label: "Base", type: "text" },
    { key: "estadoFoco", label: "Estado del foco", type: "select", options: ["Bueno", "Dañado", "Faltante"] },
    { key: "estadoDifusor", label: "Estado del difusor", type: "select", options: ["Bueno", "Dañado", "Faltante"] },
    { key: "tipoFoco", label: "Tipo de foco", type: "select", options: ["Fluorescente espiral 65W", "LED equivalente"] },
    { key: "fechaUltimoMantenimientoDifusor", label: "Último mantenimiento del difusor", type: "date", vinculadoAReporte: true },
    { key: "fechaUltimoMantenimientoBase", label: "Último mantenimiento de la base", type: "date", vinculadoAReporte: true },
    { key: "fechaUltimoCambioFoco", label: "Último cambio de foco", type: "date", vinculadoAReporte: true },
  ],

  planta_emergencia: [
    { key: "fechaUltimoMantenimientoMotor", label: "Último mantenimiento del motor diésel", type: "date", vinculadoAReporte: true },
    { key: "cambioAceite", label: "Último cambio de aceite", type: "date", vinculadoAReporte: true },
    { key: "cambioFiltroDiesel", label: "Último cambio de filtro diésel", type: "date", vinculadoAReporte: true },
    { key: "cambioAnticongelante", label: "Último cambio de anticongelante", type: "date", vinculadoAReporte: true },
    { key: "cambioFiltroAceite", label: "Último cambio de filtro de aceite", type: "date", vinculadoAReporte: true },
    { key: "observaciones", label: "Observaciones", type: "text" },
  ],

  subestacion: [
    { key: "fechaLimpiezaExterior", label: "Última limpieza exterior", type: "date", vinculadoAReporte: true },
    { key: "fechaPintura", label: "Última pintura", type: "date", vinculadoAReporte: true },
    { key: "fechaLimpiezaInterior", label: "Última limpieza interior", type: "date", vinculadoAReporte: true },
    { key: "fechaPruebasAceite", label: "Últimas pruebas de aceite", type: "date", vinculadoAReporte: true },
    { key: "fechaPruebasMeguer", label: "Últimas pruebas de meguer", type: "date", vinculadoAReporte: true },
    { key: "fechaPruebasTTR", label: "Últimas pruebas de TTR", type: "date", vinculadoAReporte: true },
    { key: "fechaPruebasResistividadTierra", label: "Últimas pruebas de resistividad de tierra física", type: "date", vinculadoAReporte: true },
    { key: "observaciones", label: "Observaciones", type: "text" },
  ],

  acometida: [
    { key: "fechaMantenimientoBasico", label: "Último mantenimiento básico", type: "date", vinculadoAReporte: true },
    { key: "fechaLimpiezaBasica", label: "Última limpieza básica", type: "date", vinculadoAReporte: true },
    { key: "fechaReaprieteBornesInterruptorPrincipal", label: "Reapriete de bornes del interruptor principal", type: "date", vinculadoAReporte: true },
    { key: "fechaReaprieteBornesInterruptorCapacitores", label: "Reapriete de bornes del interruptor de capacitores", type: "date", vinculadoAReporte: true },
    { key: "fechaLimpiezaBancoCapacitores", label: "Limpieza del banco de capacitores", type: "date", vinculadoAReporte: true },
    { key: "observaciones", label: "Observaciones", type: "text" },
  ],

  contacto_apagador: [
    { key: "tipo", label: "Tipo", type: "select", options: ["Dúplex polarizado", "Sencillo"] },
    { key: "linea", label: "Línea", type: "text" },
    { key: "marca", label: "Marca", type: "text" },
    { key: "fechaUltimaRevision", label: "Última revisión", type: "date", vinculadoAReporte: true },
    { key: "fechaUltimoReemplazo", label: "Último reemplazo", type: "date", vinculadoAReporte: true },
    { key: "observaciones", label: "Observaciones", type: "text" },
  ],

  tablero: [
    { key: "cantidadEspacios", label: "Cantidad de espacios", type: "number" },
    { key: "estadoCorazon", label: "Estado del corazón", type: "select", options: ["Bueno", "Regular", "Dañado"] },
    { key: "fechaUltimoMantenimiento", label: "Fecha último mantenimiento", type: "date", vinculadoAReporte: true },
    {
      key: "pastillas",
      label: "Pastillas",
      type: "list",
      itemSchema: [
        { key: "numeroEspacio", label: "N° de espacio", type: "number" },
        { key: "tipo", label: "Tipo", type: "select", options: ["Sencilla", "Doble", "Triple"] },
        { key: "capacidadAmperes", label: "Capacidad (A)", type: "number" },
        { key: "fechaUltimoMantenimiento", label: "Último mantenimiento", type: "date" },
        { key: "ultimoReemplazo", label: "Último reemplazo", type: "date" },
        { key: "observaciones", label: "Observaciones", type: "text" },
      ],
    },
    { key: "observaciones", label: "Observaciones", type: "text" },
  ],

  fotocelda: [
    { key: "voltaje", label: "Voltaje", type: "select", options: ["220V", "127V"] },
    { key: "fechaInstalacion", label: "Fecha de instalación", type: "date" },
    { key: "ultimoReemplazo", label: "Último reemplazo", type: "date", vinculadoAReporte: true },
  ],
};
