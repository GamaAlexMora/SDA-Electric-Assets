import { useState } from "react";
import { KeyRound, Link2, Loader2, ShieldCheck, ShieldOff, UserPlus } from "lucide-react";
import Modal from "../Modal";
import {
  crearCuentaParaMiembro,
  vincularCuentaAMiembro,
  setCuentaActiva,
  setRolCuenta,
} from "../../services/firestore/miembros";
import {
  estiloInput,
  estiloLabel,
  estiloBotonPrimario,
  estiloBotonSecundario,
  estiloBotonPeligro,
  estiloMensajeError,
  estiloMensajeExito,
  estiloPestana,
  deshabilitado,
  colores,
} from "../../config/estilosUI";

const ROLES = { tecnico: "Técnico", administrador: "Administrador" };

function mensajeFirebase(err) {
  const porCodigo = {
    "auth/email-already-in-use": "Ese correo ya tiene una cuenta. Usa “Vincular cuenta existente”.",
    "auth/invalid-email": "El correo no es válido.",
    "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
  };
  return porCodigo[err.code] ?? err.message ?? "No se pudo completar la acción.";
}

// Gestión del acceso a la app de un miembro:
//  - sin cuenta: crear una nueva o vincular una existente sin ficha
//  - con cuenta: cambiar rol y activar / desactivar
export default function CuentaAccesoModal({ miembro, cuenta, cuentasLibres, uidPropio, onClose }) {
  const [modo, setModo] = useState(cuentasLibres.length && !miembro.email ? "vincular" : "crear");
  const [email, setEmail] = useState(miembro.email ?? "");
  const [password, setPassword] = useState("");
  const [rol, setRol] = useState("tecnico");
  const [uidVincular, setUidVincular] = useState("");
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);

  const esUnoMismo = cuenta?.id === uidPropio;

  async function ejecutar(accion, textoExito, cerrar = false) {
    setTrabajando(true);
    setError(null);
    setExito(null);
    try {
      await accion();
      if (cerrar) onClose();
      else setExito(textoExito);
    } catch (err) {
      setError(mensajeFirebase(err));
    } finally {
      setTrabajando(false);
    }
  }

  // ─── Miembro con cuenta ───
  if (miembro.uid) {
    const activa = cuenta?.activo !== false;
    return (
      <Modal titulo={miembro.nombre} subtitulo="Acceso a la app" onClose={onClose} bloqueado={trabajando} anchoMax={480}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {error && <div style={estiloMensajeError}>{error}</div>}
          {exito && <div style={estiloMensajeExito}>{exito}</div>}

          <div style={{ fontSize: 14, color: colores.texto }}>
            <div style={{ color: colores.textoSuave, fontSize: 13 }}>Cuenta</div>
            <strong>{cuenta?.email ?? miembro.email ?? "—"}</strong>
            <div style={{ marginTop: 4, color: activa ? colores.exito : colores.error, fontWeight: 600, fontSize: 13 }}>
              {activa ? "Acceso activo" : "Acceso desactivado"}
            </div>
          </div>

          <div>
            <label style={estiloLabel} htmlFor="cuenta-rol">Rol</label>
            <select
              id="cuenta-rol"
              value={cuenta?.rol ?? "tecnico"}
              disabled={trabajando || esUnoMismo}
              onChange={(e) => ejecutar(() => setRolCuenta(miembro.uid, e.target.value), "Rol actualizado.")}
              style={estiloInput}
            >
              {Object.entries(ROLES).map(([valor, label]) => (
                <option key={valor} value={valor}>{label}</option>
              ))}
            </select>
            {esUnoMismo && (
              <p style={{ margin: "6px 0 0", fontSize: 12, color: colores.textoSuave }}>
                No puedes cambiar tu propio rol ni desactivar tu propia cuenta.
              </p>
            )}
          </div>

          {!esUnoMismo && (
            <button
              type="button"
              disabled={trabajando}
              onClick={() =>
                ejecutar(
                  () => setCuentaActiva(miembro.uid, !activa),
                  activa ? "Acceso desactivado: ya no podrá iniciar sesión." : "Acceso reactivado."
                )
              }
              style={deshabilitado(activa ? estiloBotonPeligro : estiloBotonPrimario, trabajando)}
            >
              {trabajando ? <Loader2 size={16} className="animate-spin" /> : activa ? <ShieldOff size={16} /> : <ShieldCheck size={16} />}
              {activa ? "Desactivar acceso" : "Reactivar acceso"}
            </button>
          )}

          <p style={{ margin: 0, fontSize: 12, color: colores.textoSuave, lineHeight: 1.5 }}>
            Los cambios de rol se aplican la próxima vez que la persona inicie sesión. Desactivar bloquea de inmediato su
            acceso a los datos.
          </p>
        </div>
      </Modal>
    );
  }

  // ─── Miembro sin cuenta ───
  const crear = (e) => {
    e.preventDefault();
    ejecutar(() => crearCuentaParaMiembro(miembro.id, { email, password, rol }), null, true);
  };
  const vincular = (e) => {
    e.preventDefault();
    if (!uidVincular) return setError("Selecciona una cuenta.");
    ejecutar(() => vincularCuentaAMiembro(miembro.id, uidVincular), null, true);
  };

  return (
    <Modal
      titulo={miembro.nombre}
      subtitulo="Dar acceso a la app"
      onClose={onClose}
      bloqueado={trabajando}
      anchoMax={480}
      pie={
        <>
          <button type="button" onClick={onClose} disabled={trabajando} style={estiloBotonSecundario}>
            Cancelar
          </button>
          <button
            type="submit"
            form={modo === "crear" ? "form-crear-cuenta" : "form-vincular-cuenta"}
            disabled={trabajando}
            style={deshabilitado(estiloBotonPrimario, trabajando)}
          >
            {trabajando ? <Loader2 size={16} className="animate-spin" /> : modo === "crear" ? <UserPlus size={16} /> : <Link2 size={16} />}
            {modo === "crear" ? "Crear cuenta" : "Vincular"}
          </button>
        </>
      }
    >
      <div style={{ display: "flex", gap: 20, borderBottom: `1px solid ${colores.borde}`, marginBottom: 20 }}>
        <button type="button" onClick={() => setModo("crear")} style={estiloPestana(modo === "crear")}>
          <KeyRound size={15} /> Crear cuenta nueva
        </button>
        <button type="button" onClick={() => setModo("vincular")} style={estiloPestana(modo === "vincular")}>
          <Link2 size={15} /> Vincular existente
        </button>
      </div>

      {error && <div style={{ ...estiloMensajeError, marginBottom: 16 }}>{error}</div>}

      {modo === "crear" ? (
        <form id="form-crear-cuenta" onSubmit={crear} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={estiloLabel} htmlFor="cuenta-email">Correo para iniciar sesión *</label>
            <input id="cuenta-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} style={estiloInput} />
          </div>
          <div>
            <label style={estiloLabel} htmlFor="cuenta-password">Contraseña temporal *</label>
            <input
              id="cuenta-password"
              type="text"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              style={estiloInput}
            />
            <p style={{ margin: "6px 0 0", fontSize: 12, color: colores.textoSuave }}>
              Mínimo 6 caracteres. Compártela con la persona por un medio privado.
            </p>
          </div>
          <div>
            <label style={estiloLabel} htmlFor="cuenta-rol-nuevo">Rol</label>
            <select id="cuenta-rol-nuevo" value={rol} onChange={(e) => setRol(e.target.value)} style={estiloInput}>
              {Object.entries(ROLES).map(([valor, label]) => (
                <option key={valor} value={valor}>{label}</option>
              ))}
            </select>
          </div>
        </form>
      ) : (
        <form id="form-vincular-cuenta" onSubmit={vincular} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {cuentasLibres.length === 0 ? (
            <p style={{ margin: 0, fontSize: 14, color: colores.textoSuave }}>
              No hay cuentas existentes sin ficha de miembro.
            </p>
          ) : (
            <>
              <label style={estiloLabel} htmlFor="cuenta-vincular">Cuenta existente sin ficha de miembro</label>
              <select id="cuenta-vincular" value={uidVincular} onChange={(e) => setUidVincular(e.target.value)} style={estiloInput}>
                <option value="">Selecciona…</option>
                {cuentasLibres.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.email ?? c.id} {c.rol ? `· ${ROLES[c.rol] ?? c.rol}` : ""}
                  </option>
                ))}
              </select>
              <p style={{ margin: 0, fontSize: 12, color: colores.textoSuave }}>
                Útil para técnicos que ya tenían cuenta antes de este módulo.
              </p>
            </>
          )}
        </form>
      )}
    </Modal>
  );
}
