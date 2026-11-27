import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Crown,
  KeyRound,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  UsersRound,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { suscribirMiembros, suscribirUsuarios, deleteMiembro, crearMiembroDesdeCuenta } from "../services/firestore/miembros";
import { suscribirEquipos, deleteEquipo } from "../services/firestore/equipos";
import MiembroFormModal from "../components/personal/MiembroFormModal";
import CuentaAccesoModal from "../components/personal/CuentaAccesoModal";
import EquipoFormModal from "../components/personal/EquipoFormModal";
import ConfirmModal from "../components/ConfirmModal";
import {
  colores,
  estiloPagina,
  estiloInput,
  estiloBotonPrimario,
  estiloBotonTexto,
  estiloTarjeta,
  estiloEncabezadoSeccion,
  estiloMensajeError,
  estiloPestana,
  estiloChip,
} from "../config/estilosUI";

const ROLES = { tecnico: "Técnico", administrador: "Administrador" };

function ChipAcceso({ miembro, cuenta }) {
  if (!miembro.uid) return <span style={estiloChip(colores.textoSuave, "#F1F5F9")}>Sin cuenta</span>;
  if (cuenta?.activo === false) return <span style={estiloChip(colores.error, colores.errorFondo)}>Acceso desactivado</span>;
  return (
    <span style={estiloChip()}>
      <KeyRound size={11} /> {ROLES[cuenta?.rol] ?? "Con acceso"}
    </span>
  );
}

function BotonAccion({ icono: Icono, children, onClick, color = colores.marca }) {
  return (
    <button type="button" onClick={onClick} style={{ ...estiloBotonTexto, color }}>
      <Icono size={15} /> {children}
    </button>
  );
}

export default function PersonalDashboard() {
  const { user } = useAuth();
  const [pestana, setPestana] = useState("miembros");
  const [miembros, setMiembros] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [cuentas, setCuentas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [busqueda, setBusqueda] = useState("");

  // Modales: guardamos ids y derivamos los datos de las listas en vivo,
  // así un modal abierto refleja los cambios al instante.
  const [miembroForm, setMiembroForm] = useState(null); // null | "nuevo" | id
  const [miembroAcceso, setMiembroAcceso] = useState(null);
  const [equipoForm, setEquipoForm] = useState(null);
  const [confirmacion, setConfirmacion] = useState(null);

  useEffect(() => {
    const alFallar = (err) => {
      console.error(err);
      setError("No se pudo cargar el personal. Verifica tus permisos de administrador.");
      setCargando(false);
    };
    const desuscribir = [
      suscribirMiembros((lista) => {
        setMiembros(lista);
        setCargando(false);
      }, alFallar),
      suscribirEquipos(setEquipos, alFallar),
      suscribirUsuarios(setCuentas, alFallar),
    ];
    return () => desuscribir.forEach((fn) => fn());
  }, []);

  const cuentaPorUid = useMemo(() => new Map(cuentas.map((c) => [c.id, c])), [cuentas]);
  const miembroPorId = useMemo(() => new Map(miembros.map((m) => [m.id, m])), [miembros]);
  const equipoPorId = useMemo(() => new Map(equipos.map((e) => [e.id, e])), [equipos]);
  const cuentasLibres = useMemo(() => cuentas.filter((c) => !c.miembroId), [cuentas]);

  const termino = busqueda.trim().toLowerCase();
  const miembrosVisibles = miembros.filter(
    (m) => !termino || m.nombre.toLowerCase().includes(termino) || m.puesto?.toLowerCase().includes(termino)
  );
  const equiposVisibles = equipos.filter((e) => !termino || e.nombre.toLowerCase().includes(termino));

  function confirmarBorrarMiembro(m) {
    setConfirmacion({
      titulo: "Eliminar miembro",
      mensaje: (
        <>
          ¿Eliminar a <strong>{m.nombre}</strong>? Saldrá de sus equipos.
          {m.uid && " Su cuenta de acceso quedará desactivada."} Las tareas que ya tiene asignadas conservarán su nombre.
        </>
      ),
      textoConfirmar: "Eliminar",
      onConfirmar: () => deleteMiembro(m.id),
    });
  }

  function confirmarBorrarEquipo(e) {
    setConfirmacion({
      titulo: "Eliminar equipo",
      mensaje: (
        <>
          ¿Eliminar el equipo <strong>{e.nombre}</strong>? Los miembros no se eliminan. Las tareas asignadas a este equipo
          conservarán el nombre, pero dejarán de aparecer en “Mis Tareas” de sus integrantes.
        </>
      ),
      textoConfirmar: "Eliminar",
      onConfirmar: () => deleteEquipo(e.id),
    });
  }

  const miembroEnForm = miembroForm && miembroForm !== "nuevo" ? miembroPorId.get(miembroForm) : null;
  const miembroEnAcceso = miembroAcceso ? miembroPorId.get(miembroAcceso) : null;
  const equipoEnForm = equipoForm && equipoForm !== "nuevo" ? equipoPorId.get(equipoForm) : null;

  return (
    <div style={estiloPagina}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ color: colores.texto, fontSize: 24, fontWeight: "bold", margin: "0 0 8px" }}>Personal y Equipos</h2>
          <p style={{ color: colores.textoSuave, fontSize: 14, margin: 0 }}>
            Integrantes del equipo de mantenimiento, sus equipos de trabajo y su acceso a la app.
          </p>
        </div>

        <div style={{ display: "flex", gap: 24, borderBottom: `1px solid ${colores.borde}`, marginBottom: 20 }}>
          <button type="button" onClick={() => setPestana("miembros")} style={estiloPestana(pestana === "miembros")}>
            <Users size={16} /> Miembros ({miembros.length})
          </button>
          <button type="button" onClick={() => setPestana("equipos")} style={estiloPestana(pestana === "equipos")}>
            <UsersRound size={16} /> Equipos ({equipos.length})
          </button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginBottom: 24, alignItems: "center" }}>
          <div style={{ flex: "1 1 250px", position: "relative" }}>
            <Search size={18} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: colores.textoTenue }} />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={pestana === "miembros" ? "Buscar por nombre o puesto…" : "Buscar equipo…"}
              style={{ ...estiloInput, paddingLeft: 40, height: 45 }}
            />
          </div>
          <button
            type="button"
            onClick={() => (pestana === "miembros" ? setMiembroForm("nuevo") : setEquipoForm("nuevo"))}
            style={{ ...estiloBotonPrimario, height: 45, padding: "0 24px" }}
          >
            <Plus size={18} /> {pestana === "miembros" ? "Nuevo miembro" : "Nuevo equipo"}
          </button>
        </div>

        {error && (
          <div style={{ ...estiloMensajeError, display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
            <AlertCircle size={20} /> {error}
          </div>
        )}
        {!error && cargando && <div style={{ color: colores.textoSuave, textAlign: "center", padding: 40 }}>Cargando personal…</div>}

        {!error && !cargando && pestana === "miembros" && (
          <>
            {cuentasLibres.length > 0 && (
              <div style={{ ...estiloTarjeta, borderColor: colores.marcaBordeSuave, backgroundColor: colores.marcaHoverFondo, marginBottom: 24 }}>
                <div style={{ ...estiloEncabezadoSeccion, color: colores.marca }}>Cuentas sin ficha de miembro</div>
                <p style={{ margin: "0 0 12px", fontSize: 13, color: colores.textoSuave }}>
                  Estas cuentas pueden iniciar sesión pero no aparecen en asignaciones ni en “Mis Tareas” hasta tener ficha.
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {cuentasLibres.map((c) => (
                    <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 14, color: colores.texto }}>
                        {c.nombre || c.email || c.id}
                        <span style={{ color: colores.textoSuave }}> · {ROLES[c.rol] ?? "Sin rol"}</span>
                        {c.activo === false && <span style={{ color: colores.error }}> · desactivada</span>}
                      </span>
                      <BotonAccion
                        icono={UserPlus}
                        onClick={() => crearMiembroDesdeCuenta(c).catch((err) => setError(err.message))}
                      >
                        Crear ficha
                      </BotonAccion>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={estiloEncabezadoSeccion}>Integrantes registrados</div>
            {miembrosVisibles.length === 0 ? (
              <div style={{ ...estiloTarjeta, borderStyle: "dashed", textAlign: "center", color: colores.textoSuave, padding: 40 }}>
                {miembros.length === 0 ? "Todavía no hay miembros registrados." : "Ningún miembro coincide con la búsqueda."}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {miembrosVisibles.map((m) => {
                  const cuenta = m.uid ? cuentaPorUid.get(m.uid) : null;
                  const equiposDelMiembro = (m.equipoIds ?? []).map((id) => equipoPorId.get(id)).filter(Boolean);
                  return (
                    <div key={m.id} style={{ ...estiloTarjeta, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                      <div style={{ flex: "1 1 260px", minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <span style={{ color: colores.texto, fontWeight: 600, fontSize: 15 }}>{m.nombre}</span>
                          <ChipAcceso miembro={m} cuenta={cuenta} />
                        </div>
                        <div style={{ color: colores.textoTenue, fontSize: 13, marginTop: 4, display: "flex", gap: 12, flexWrap: "wrap" }}>
                          {m.puesto && <span>{m.puesto}</span>}
                          {m.telefono && (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                              <Phone size={12} /> {m.telefono}
                            </span>
                          )}
                        </div>
                        {equiposDelMiembro.length > 0 && (
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                            {equiposDelMiembro.map((e) => (
                              <span key={e.id} style={estiloChip(colores.texto, "#F1F5F9")}>
                                {e.liderId === m.id && <Crown size={11} color={colores.marca} />} {e.nombre}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        <BotonAccion icono={KeyRound} onClick={() => setMiembroAcceso(m.id)}>Acceso</BotonAccion>
                        <BotonAccion icono={Pencil} onClick={() => setMiembroForm(m.id)}>Editar</BotonAccion>
                        {m.uid !== user?.uid && (
                          <BotonAccion icono={Trash2} color={colores.error} onClick={() => confirmarBorrarMiembro(m)}>
                            Eliminar
                          </BotonAccion>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {!error && !cargando && pestana === "equipos" && (
          <>
            <div style={estiloEncabezadoSeccion}>Equipos de trabajo</div>
            {equiposVisibles.length === 0 ? (
              <div style={{ ...estiloTarjeta, borderStyle: "dashed", textAlign: "center", color: colores.textoSuave, padding: 40 }}>
                {equipos.length === 0 ? "Todavía no hay equipos. Crea uno y asígnale líder y miembros." : "Ningún equipo coincide con la búsqueda."}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {equiposVisibles.map((e) => {
                  const lider = e.liderId ? miembroPorId.get(e.liderId) : null;
                  const integrantes = (e.miembroIds ?? []).map((id) => miembroPorId.get(id)).filter(Boolean);
                  return (
                    <div key={e.id} style={{ ...estiloTarjeta, display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
                      <div style={{ flex: "1 1 300px", minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <UsersRound size={20} color={colores.marca} />
                          <span style={{ color: colores.texto, fontWeight: 600, fontSize: 15 }}>{e.nombre}</span>
                          <span style={{ color: colores.textoTenue, fontSize: 13 }}>
                            · {integrantes.length} {integrantes.length === 1 ? "integrante" : "integrantes"}
                          </span>
                        </div>
                        {e.descripcion && <div style={{ color: colores.textoSuave, fontSize: 13, marginTop: 4 }}>{e.descripcion}</div>}
                        <div style={{ fontSize: 13, marginTop: 8, color: colores.texto, display: "flex", alignItems: "center", gap: 6 }}>
                          <Crown size={14} color={colores.marca} />
                          <span style={{ color: colores.textoSuave }}>Líder:</span> {lider?.nombre ?? "Sin líder asignado"}
                        </div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                          {integrantes.map((m) => (
                            <span key={m.id} style={estiloChip(colores.texto, "#F1F5F9")}>{m.nombre}</span>
                          ))}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 4 }}>
                        <BotonAccion icono={Pencil} onClick={() => setEquipoForm(e.id)}>Editar</BotonAccion>
                        <BotonAccion icono={Trash2} color={colores.error} onClick={() => confirmarBorrarEquipo(e)}>
                          Eliminar
                        </BotonAccion>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {miembroForm && (
        <MiembroFormModal key={miembroForm} miembro={miembroEnForm} onClose={() => setMiembroForm(null)} />
      )}
      {miembroEnAcceso && (
        <CuentaAccesoModal
          key={miembroEnAcceso.id + (miembroEnAcceso.uid ?? "")}
          miembro={miembroEnAcceso}
          cuenta={miembroEnAcceso.uid ? cuentaPorUid.get(miembroEnAcceso.uid) : null}
          cuentasLibres={cuentasLibres}
          uidPropio={user?.uid}
          onClose={() => setMiembroAcceso(null)}
        />
      )}
      {equipoForm && (
        <EquipoFormModal key={equipoForm} equipo={equipoEnForm} miembros={miembros} onClose={() => setEquipoForm(null)} />
      )}
      {confirmacion && <ConfirmModal {...confirmacion} onClose={() => setConfirmacion(null)} />}
    </div>
  );
}
