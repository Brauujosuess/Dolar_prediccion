import { useEffect, useState } from "react";
import { API } from "./config";
import Aviso from "./Aviso";

const PREFS_INICIALES = {
  resumenDiario: true,
  baratoCaro: true,
  umbralBarato: 3,
  umbralCaro: 3,
  volatilidad: true,
  precios: [],
};

const soportado =
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;
const esIOS = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
const instalada =
  typeof window !== "undefined" &&
  (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true);

function claveAUint8(base64) {
  const relleno = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + relleno).replace(/-/g, "+").replace(/_/g, "/");
  const crudo = atob(b64);
  return Uint8Array.from([...crudo].map((c) => c.charCodeAt(0)));
}

function cargarPrefs() {
  try {
    return { ...PREFS_INICIALES, ...JSON.parse(localStorage.getItem("alertasDolar") || "{}") };
  } catch {
    return PREFS_INICIALES;
  }
}

async function post(ruta, cuerpo) {
  const res = await fetch(`${API}${ruta}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  const datos = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(datos.error || "Error del servidor");
  return datos;
}

function Alertas() {
  const [prefs, setPrefs] = useState(cargarPrefs);
  const [suscrito, setSuscrito] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState("info");

  const avisar = (tipo, texto) => {
    setTipoMensaje(tipo);
    setMensaje(texto);
  };
  const [nuevoTipo, setNuevoTipo] = useState("debajo");
  const [nuevoPrecio, setNuevoPrecio] = useState("");

  useEffect(() => {
    if (!soportado) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setSuscrito(!!sub))
      .catch(() => {});
  }, []);

  const cambiar = (campo, valor) => {
    const nuevas = { ...prefs, [campo]: valor };
    setPrefs(nuevas);
    localStorage.setItem("alertasDolar", JSON.stringify(nuevas));
    avisar("info", suscrito ? "Hay cambios sin guardar. Pulsa «Guardar alertas»." : "");
  };

  const ejecutar = async (accion) => {
    setOcupado(true);
    avisar("info", "");
    try {
      await accion();
    } catch (e) {
      avisar("error", e.message || "Algo salió mal.");
    } finally {
      setOcupado(false);
    }
  };

  const suscripcionActual = async () => {
    const reg = await navigator.serviceWorker.ready;
    return reg.pushManager.getSubscription();
  };

  const activar = () =>
    ejecutar(async () => {
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") throw new Error("Las notificaciones están bloqueadas. Actívalas en los permisos del navegador.");
      const reg = await navigator.serviceWorker.ready;
      const respuesta = await fetch(`${API}/api/push/clave`);
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(datos.error || "El servidor no tiene las notificaciones configuradas.");
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: claveAUint8(datos.clave),
        });
      }
      await post("/api/push/suscribir", { subscription: sub.toJSON(), prefs });
      setSuscrito(true);
      avisar("exito", "Alertas activadas en este dispositivo.");
    });

  const guardar = () =>
    ejecutar(async () => {
      const sub = await suscripcionActual();
      if (!sub) throw new Error("Primero activa las alertas.");
      await post("/api/push/suscribir", { subscription: sub.toJSON(), prefs });
      avisar("exito", "Alertas guardadas.");
    });

  const probar = () =>
    ejecutar(async () => {
      const sub = await suscripcionActual();
      if (!sub) throw new Error("Primero activa las alertas.");
      await post("/api/push/probar", { endpoint: sub.endpoint });
      avisar("exito", "Prueba enviada. Debe llegarte en unos segundos.");
    });

  const desactivar = () =>
    ejecutar(async () => {
      const sub = await suscripcionActual();
      if (sub) {
        await post("/api/push/desuscribir", { endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      setSuscrito(false);
      avisar("exito", "Alertas desactivadas.");
    });

  const agregarPrecio = () => {
    const precio = Number(nuevoPrecio);
    if (!precio || precio <= 0) return;
    cambiar("precios", [...prefs.precios, { tipo: nuevoTipo, precio }]);
    setNuevoPrecio("");
  };

  const quitarPrecio = (i) => cambiar("precios", prefs.precios.filter((_, k) => k !== i));

  if (!soportado) {
    return (
      <section className="dx-card">
        <h2 className="dx-section-title">Alertas</h2>
        <Aviso tipo="info">
          Este navegador no admite notificaciones.
          {esIOS && " En iPhone necesitas iOS 16.4 o superior y abrir la app desde la pantalla de inicio."}
        </Aviso>
      </section>
    );
  }

  const Interruptor = ({ campo, titulo, detalle }) => (
    <label className="dx-alert-item">
      <div className="dx-alert-text">
        <strong>{titulo}</strong>
        <span>{detalle}</span>
      </div>
      <span className="dx-switch">
        <input type="checkbox" checked={prefs[campo]} onChange={(e) => cambiar(campo, e.target.checked)} />
        <span className="dx-slider" />
      </span>
    </label>
  );

  return (
    <section className="dx-card">
      <h2 className="dx-section-title">Alertas</h2>
      <p className="dx-muted">Recibe un aviso en este dispositivo cuando pase algo que te interesa.</p>

      {esIOS && !instalada && (
        <div className="dx-info-box">
          En iPhone, primero agrega esta app a la pantalla de inicio (Compartir, y luego «Agregar a pantalla de
          inicio») y ábrela desde ahí. Si no, las notificaciones no funcionan.
        </div>
      )}

      <Interruptor campo="resumenDiario" titulo="Resumen diario" detalle="El precio del día y el rango a 5 días" />

      <Interruptor campo="baratoCaro" titulo="Barato o caro"
        detalle="Cuando el dólar se aleje de su promedio de 60 días" />
      {prefs.baratoCaro && (
        <div className="dx-thresholds">
          <label className="dx-field">
            Barato si está a (% o más por debajo)
            <input className="dx-input" type="number" inputMode="decimal" min="0.5" step="0.5"
              value={prefs.umbralBarato} onChange={(e) => cambiar("umbralBarato", e.target.value)} />
          </label>
          <label className="dx-field">
            Caro si está a (% o más por encima)
            <input className="dx-input" type="number" inputMode="decimal" min="0.5" step="0.5"
              value={prefs.umbralCaro} onChange={(e) => cambiar("umbralCaro", e.target.value)} />
          </label>
        </div>
      )}

      <Interruptor campo="volatilidad" titulo="Semana riesgosa" detalle="Cuando la volatilidad suba" />

      <h3 className="dx-card-title" style={{ marginTop: 20 }}>Precios que me interesan</h3>
      <div className="dx-price-form">
        <select className="dx-select" value={nuevoTipo} onChange={(e) => setNuevoTipo(e.target.value)}>
          <option value="debajo">Avisar si baja de</option>
          <option value="encima">Avisar si sube de</option>
        </select>
        <input className="dx-input" type="number" inputMode="decimal" step="0.01" placeholder="19.50"
          value={nuevoPrecio} onChange={(e) => setNuevoPrecio(e.target.value)} />
        <button className="dx-btn dx-btn-secondary" onClick={agregarPrecio}>Agregar</button>
      </div>
      {prefs.precios.length === 0 ? (
        <p className="dx-muted" style={{ marginTop: 10 }}>Aún no agregas ningún precio.</p>
      ) : (
        <div className="dx-chips">
          {prefs.precios.map((p, i) => (
            <span className="dx-tag" key={`${p.tipo}${p.precio}`}>
              {p.tipo === "debajo" ? "Baja de" : "Sube de"} ${Number(p.precio).toFixed(2)}
              <button onClick={() => quitarPrecio(i)} aria-label="Quitar precio">×</button>
            </span>
          ))}
        </div>
      )}

      <div className="dx-actions">
        {!suscrito ? (
          <button className="dx-btn dx-btn-primary" onClick={activar} disabled={ocupado}>
            Activar alertas en este dispositivo
          </button>
        ) : (
          <>
            <button className="dx-btn dx-btn-primary" onClick={guardar} disabled={ocupado}>Guardar alertas</button>
            <button className="dx-btn dx-btn-secondary" onClick={probar} disabled={ocupado}>Enviar prueba</button>
            <button className="dx-btn dx-btn-ghost" onClick={desactivar} disabled={ocupado}>Desactivar</button>
          </>
        )}
      </div>

      {ocupado && <Aviso tipo="cargando" titulo="Procesando..." />}
      {!ocupado && mensaje && (
        <Aviso tipo={tipoMensaje} titulo={tipoMensaje === "error" ? "No se pudo completar" : undefined}>
          {mensaje}
        </Aviso>
      )}
    </section>
  );
}

export default Alertas;