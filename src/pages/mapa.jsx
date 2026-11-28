import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getZona, getZonasHijas } from "../services/firestore/zonas";
import { getDispositivosPorZona, createDispositivo } from "../services/firestore/dispositivos";
import { TIPOS_DISPOSITIVO, TIPO_LABELS } from "../config/deviceSchemas";
import { ESTADO_DEFAULT } from "../config/estados";
import { theme } from "../config/theme";
import ZonaBackground from "../components/ZonaBackground";
import SubzonaPicker from "../components/SubzonaPicker";
import DeviceMarkerOverlay from "../components/DeviceMarkerOverlay";
import ZonaStage from "../components/ZonaStage";

const estiloBotonFlotante = {
    padding: "8px 14px",
    background: theme.surface,
    border: `1px solid ${theme.border}`,
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 600,
    color: theme.textPrimary,
    cursor: "pointer",
    boxShadow: "0 1px 4px rgba(15, 23, 42, 0.1)",
    whiteSpace: "nowrap",
};

export default function MapView() {
    const { user, esAdmin } = useAuth();
    const navigate = useNavigate();

    // pila de ids de zona ya recorridos, guardada en la URL (?ruta=a,b,c) -
    // así "Volver" desde el detalle de un dispositivo (navigate(-1)) regresa
    // a la misma sala en vez de reiniciar siempre al mapa general.
    const [searchParams, setSearchParams] = useSearchParams();
    const zonaStack = useMemo(() => {
        const ruta = searchParams.get("ruta");
        return ruta ? ruta.split(",") : [];
    }, [searchParams]);
    const zonaActualId = zonaStack.at(-1) ?? null;
    // ?resaltar=<dispositivoId>: llegada desde una tarea, hace pulsar ese pin.
    const resaltadoId = searchParams.get("resaltar");
    const enRaiz = zonaActualId === null;

    const [zonaActual, setZonaActual] = useState(null); // doc de la zona actual, null en la raíz
    const [hijas, setHijas] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);

    const esHoja = zonaActual?.esHoja === true;

    const [dispositivos, setDispositivos] = useState([]);
    const [colocando, setColocando] = useState(false);
    const [tipoNuevo, setTipoNuevo] = useState(TIPOS_DISPOSITIVO[0]);
    const [nombreNuevo, setNombreNuevo] = useState("");

    useEffect(() => {
        let cancelado = false;

        async function cargar() {
            setCargando(true);
            setError(null);
            try {
                const [zona, hijasZona] = await Promise.all([
                    zonaActualId ? getZona(zonaActualId) : Promise.resolve(null),
                    getZonasHijas(zonaActualId),
                ]);
                if (cancelado) return;
                setZonaActual(zona);
                setHijas(hijasZona);
            } catch (err) {
                if (cancelado) return;
                setError(err.message ?? "No se pudo cargar la zona.");
            } finally {
                if (!cancelado) setCargando(false);
            }
        }

        cargar();
        return () => {
            cancelado = true;
        };
    }, [zonaActualId]);

    useEffect(() => {
        if (!esHoja || !zonaActualId) return;
        let cancelado = false;
        getDispositivosPorZona(zonaActualId).then((lista) => {
            if (!cancelado) setDispositivos(lista);
        });
        return () => {
            cancelado = true;
        };
    }, [esHoja, zonaActualId]);

    // usamos el SVG propio (mapa general o zona con tieneSvgPersonalizado, sin ser hoja)
    const usaSvgNav = enRaiz || (!esHoja && zonaActual?.tieneSvgPersonalizado);

    // mapa id-de-elemento-svg -> zona hija, para emparejar clics
    const hijasPorSvgElementId = useMemo(() => {
        const mapa = new Map();
        for (const hija of hijas) {
            if (hija.svgElementId) mapa.set(hija.svgElementId, hija);
        }
        return mapa;
    }, [hijas]);

    const entrarAZona = (zonaId) => {
        const nuevaRuta = [...zonaStack, zonaId];
        setSearchParams({ ruta: nuevaRuta.join(",") });
    };

    const volver = () => {
        setColocando(false);
        const nuevaRuta = zonaStack.slice(0, -1);
        if (nuevaRuta.length > 0) {
            setSearchParams({ ruta: nuevaRuta.join(",") });
        } else {
            setSearchParams({});
        }
    };

    // manejar clics dentro de un SVG dibujado a mano (navegación)
    const handleClick = (e) => {
        const id = e.target.id;
        const hija = hijasPorSvgElementId.get(id);
        if (hija) {
            entrarAZona(hija.id);
        }
    };

    const handleMouseOver = (e) => {
        const id = e.target.id;
        if (id && hijasPorSvgElementId.has(id)) {
            e.target.style.fill = "#5EEAD4";
            e.target.style.cursor = "pointer";
            e.target.style.transition = "0.2s";
        }
    };

    const handleMouseOut = (e) => {
        const id = e.target.id;
        if (id && hijasPorSvgElementId.has(id)) {
            e.target.style.fill = "#D9D9D9";
        }
    };

    const handleColocar = async (x, y) => {
        const id = await createDispositivo({
            zonaId: zonaActualId,
            tipo: tipoNuevo,
            nombre: nombreNuevo || TIPO_LABELS[tipoNuevo],
            x,
            y,
            uid: user?.uid,
        });
        setColocando(false);
        setNombreNuevo("");
        setDispositivos((lista) => [
            ...lista,
            { id, zonaId: zonaActualId, tipo: tipoNuevo, nombre: nombreNuevo || TIPO_LABELS[tipoNuevo], x, y, estadoActual: ESTADO_DEFAULT },
        ]);
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%" }}>
            {/* barra superior: Volver + nombre de zona + herramientas admin, todo en una
                sola fila que reserva su propio espacio (no flota encima del contenido,
                así nunca tapa las tarjetas de subzonas ni nada de lo que hay debajo) */}
            <div
                style={{
                    flexShrink: 0,
                    padding: 16,
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 10,
                    alignItems: "center",
                }}
            >
                {zonaStack.length > 0 && (
                    <button onClick={volver} style={estiloBotonFlotante}>
                        ← Volver
                    </button>
                )}

                {zonaActual && (
                    <span
                        style={{
                            ...estiloBotonFlotante,
                            cursor: "default",
                            color: theme.textSecondary,
                            fontWeight: 500,
                        }}
                    >
                        📍 {zonaActual.nombre}
                    </span>
                )}

                {/* Crear dispositivos es exclusivo de administradores (firestore.rules) */}
                {esHoja && esAdmin && (
                    <div
                        style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 8,
                            alignItems: "center",
                            background: theme.surface,
                            border: `1px solid ${theme.border}`,
                            padding: 10,
                            borderRadius: 8,
                            boxShadow: "0 1px 4px rgba(15, 23, 42, 0.1)",
                            fontFamily: theme.fontFamily,
                            fontSize: 14,
                        }}
                    >
                        <select
                            value={tipoNuevo}
                            onChange={(e) => setTipoNuevo(e.target.value)}
                            style={{ padding: 6, borderRadius: 6, border: `1px solid ${theme.border}` }}
                        >
                            {TIPOS_DISPOSITIVO.map((tipo) => (
                                <option key={tipo} value={tipo}>
                                    {TIPO_LABELS[tipo]}
                                </option>
                            ))}
                        </select>
                        <input
                            placeholder="Nombre"
                            value={nombreNuevo}
                            onChange={(e) => setNombreNuevo(e.target.value)}
                            style={{ width: 140, padding: 6, borderRadius: 6, border: `1px solid ${theme.border}` }}
                        />
                        <button
                            onClick={() => setColocando((v) => !v)}
                            style={{
                                padding: "7px 14px",
                                borderRadius: 6,
                                border: "none",
                                background: colocando ? theme.danger : theme.accent,
                                color: "white",
                                fontWeight: 600,
                                cursor: "pointer",
                            }}
                        >
                            {colocando ? "Cancelar" : "+ Agregar dispositivo"}
                        </button>
                        {colocando && <span style={{ color: theme.textSecondary }}>Haz clic en el mapa para colocarlo</span>}
                    </div>
                )}
            </div>

            <div style={{ flex: 1, position: "relative", minHeight: 0 }}>
                {cargando ? (
                    <p style={{ padding: 20, fontFamily: theme.fontFamily, color: theme.textSecondary }}>Cargando...</p>
                ) : error ? (
                    <p style={{ padding: 20, color: theme.danger, fontFamily: theme.fontFamily }}>
                        No se pudieron cargar las zonas: {error}
                    </p>
                ) : usaSvgNav ? (
                    <ZonaBackground
                        zona={zonaActual}
                        onClick={handleClick}
                        onMouseOver={handleMouseOver}
                        onMouseOut={handleMouseOut}
                    />
                ) : esHoja ? (
                    <ZonaStage zona={zonaActual}>
                        <ZonaBackground zona={zonaActual} />
                        <DeviceMarkerOverlay
                            dispositivos={dispositivos}
                            resaltadoId={resaltadoId}
                            onSelect={(id) => navigate(`/dispositivo/${id}`)}
                            modoColocar={esAdmin && colocando}
                            onColocar={handleColocar}
                        />
                    </ZonaStage>
                ) : hijas.length > 0 ? (
                    <SubzonaPicker zonas={hijas} onSelect={entrarAZona} />
                ) : (
                    <ZonaBackground zona={zonaActual} />
                )}
            </div>
        </div>
    );
}
