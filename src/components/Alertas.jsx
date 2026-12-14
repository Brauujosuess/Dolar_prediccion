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

  const campo = { fontSize: 16, padding: 6 };
  const fila = { display: "flex", alignItems: "center", gap: 8, margin: "10px 0", flexWrap: "wrap" };

  if (!soportado) {
    return (
      <div>
        <h2>Alertas</h2>
        <p>
          Este navegador no admite notificaciones.
          {esIOS && " En iPhone necesitas iOS 16.4 o superior y abrir la app desde la pantalla de inicio."}
        </p>
      </div>
    );
  }

  return (
    <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 16, marginBottom: 32 }}>
      <h2 style={{ marginTop: 0 }}>Alertas</h2>

      {esIOS && !instalada && (
        <p style={{ background: "#fff8e1", padding: 8, borderRadius: 6 }}>
          En iPhone, primero agrega esta app a la pantalla de inicio (Compartir, y luego "Agregar a pantalla
          de inicio") y ábrela desde ahí. Si no, las notificaciones no funcionan.
        </p>
      )}

      <label style={fila}>
        <input type="checkbox" checked={prefs.resumenDiario} onChange={(e) => cambiar("resumenDiario", e.target.checked)} />
        Resumen diario con el precio del día
      </label>

      <label style={fila}>
        <input type="checkbox" checked={prefs.baratoCaro} onChange={(e) => cambiar("baratoCaro", e.target.checked)} />
        Avisarme cuando esté barato o caro frente a su promedio de 60 días
      </label>
      {prefs.baratoCaro && (
        <div style={{ ...fila, marginLeft: 24 }}>
          <span>Barato si está</span>
          <input type="number" min="0.5" step="0.5" value={prefs.umbralBarato} style={{ ...campo, width: 70 }}
            onChange={(e) => cambiar("umbralBarato", e.target.value)} />
          <span>% o más por debajo. Caro si está</span>
          <input type="number" min="0.5" step="0.5" value={prefs.umbralCaro} style={{ ...campo, width: 70 }}
            onChange={(e) => cambiar("umbralCaro", e.target.value)} />
          <span>% o más por encima.</span>
        </div>
      )}

      <label style={fila}>
        <input type="checkbox" checked={prefs.volatilidad} onChange={(e) => cambiar("volatilidad", e.target.checked)} />
        Avisarme cuando la volatilidad suba (semana riesgosa)
      </label>

      <h3>Precios que me interesan</h3>
      <div style={fila}>
        <select value={nuevoTipo} onChange={(e) => setNuevoTipo(e.target.value)} style={campo}>
          <option value="debajo">Avisar si baja de</option>
          <option value="encima">Avisar si sube de</option>
        </select>
        <input type="number" step="0.01" placeholder="19.50" value={nuevoPrecio} style={{ ...campo, width: 100 }}
          onChange={(e) => setNuevoPrecio(e.target.value)} />
        <button onClick={agregarPrecio} style={campo}>Agregar</button>
      </div>
      {prefs.precios.length === 0 && <small>Aún no agregas ningún precio.</small>}
      <ul>
        {prefs.precios.map((p, i) => (
          <li key={`${p.tipo}${p.precio}`}>
            {p.tipo === "debajo" ? "Si baja de" : "Si sube de"} ${Number(p.precio).toFixed(2)}{" "}
            <button onClick={() => quitarPrecio(i)}>Quitar</button>
          </li>
        ))}
      </ul>

      <div style={fila}>
        {!suscrito ? (
          <button onClick={activar} disabled={ocupado} style={{ ...campo, fontWeight: "bold" }}>
            Activar alertas en este dispositivo
          </button>
        ) : (
          <>
            <button onClick={guardar} disabled={ocupado} style={{ ...campo, fontWeight: "bold" }}>Guardar alertas</button>
            <button onClick={probar} disabled={ocupado} style={campo}>Enviar prueba</button>
            <button onClick={desactivar} disabled={ocupado} style={campo}>Desactivar</button>
          </>
        )}
      </div>

      {ocupado && <Aviso tipo="cargando" titulo="Procesando..." />}
      {!ocupado && mensaje && (
        <Aviso tipo={tipoMensaje} titulo={tipoMensaje === "error" ? "No se pudo completar" : undefined}>
          {mensaje}
        </Aviso>
      )}
      <small>
        Son reglas que tú defines sobre datos históricos de Banxico. No son una predicción ni una recomendación
        de compra o venta.
      </small>
    </div>
  );
}

export default Alertas;