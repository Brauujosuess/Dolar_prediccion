import { useEffect, useState } from "react";
import { API } from "./config";
import Aviso from "./Aviso";

const COLOR_NIVEL = {
  tranquila: "#2e7d32",
  normal: "#f9a825",
  "volátil": "#c62828",
};

function Tarjeta({ titulo, children }) {
  return (
    <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 16, minWidth: 220, flex: 1 }}>
      <h3 style={{ margin: "0 0 8px" }}>{titulo}</h3>
      {children}
    </div>
  );
}

function PanelDolar() {
  const [panel, setPanel] = useState(null);
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);

  const reintentar = () => {
    setError(false);
    setPanel(null);
    setIntento((n) => n + 1);
  };

  useEffect(() => {
    fetch(`${API}/api/dolar/panel`)
      .then((res) => {
        if (!res.ok) throw new Error("Error del servidor");
        return res.json();
      })
      .then(setPanel)
      .catch(() => setError(true));
  }, [intento]);

  if (error) {
    return (
      <Aviso tipo="error" titulo="No se pudo cargar el panel del dólar" onReintentar={reintentar}>
        No hay conexión con el servidor. Revisa que el backend esté corriendo (<code>node server.js</code>)
        y vuelve a intentarlo.
      </Aviso>
    );
  }
  if (!panel) return <Aviso tipo="cargando" titulo="Cargando panel..." />;

  const { precio, fecha, cambio_1d_pct, medias, ultimo_anio, volatilidad, rangos } = panel;
  const signo = (n) => (n > 0 ? "+" : "");
  const color = COLOR_NIVEL[volatilidad.nivel];

  return (
    <div style={{ marginBottom: 32 }}>
      <h2>Panel del dólar</h2>
      <p>
        <strong style={{ fontSize: 32 }}>${precio.toFixed(4)}</strong> MXN &nbsp;
        <span style={{ color: cambio_1d_pct >= 0 ? "#c62828" : "#2e7d32" }}>
          {signo(cambio_1d_pct)}{cambio_1d_pct.toFixed(2)}% vs. día anterior
        </span>
        <br />
        <small>Dato de Banxico (FIX) del {fecha}</small>
      </p>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <Tarjeta titulo="¿Caro o barato hoy?">
          <p>
            Vs. promedio de 20 días (${medias.m20.toFixed(2)}):{" "}
            <strong>{signo(medias.dist_m20_pct)}{medias.dist_m20_pct.toFixed(1)}%</strong>
          </p>
          <p>
            Vs. promedio de 60 días (${medias.m60.toFixed(2)}):{" "}
            <strong>{signo(medias.dist_m60_pct)}{medias.dist_m60_pct.toFixed(1)}%</strong>
          </p>
          <p>
            Rango del último año: ${ultimo_anio.min.toFixed(2)} a ${ultimo_anio.max.toFixed(2)}.
            Hoy está en el <strong>{ultimo_anio.posicion_pct.toFixed(0)}%</strong> de ese rango.
          </p>
        </Tarjeta>

        <Tarjeta titulo="Rango esperado">
          {rangos.map((r) => (
            <p key={r.dias}>
              En {r.dias} días: <strong>${r.bajo.toFixed(2)} a ${r.alto.toFixed(2)}</strong>
            </p>
          ))}
          <small>Con ~80% de probabilidad histórica. No indica hacia dónde irá el dólar.</small>
        </Tarjeta>

        <Tarjeta titulo="Nivel de riesgo">
          <p style={{ fontSize: 24, margin: "0 0 8px", color, fontWeight: "bold" }}>
            Semana {volatilidad.nivel}
          </p>
          <p>
            Movimiento diario típico: {volatilidad.diaria_pct.toFixed(2)}%
            <br />
            Más volátil que el {volatilidad.percentil_5_anios.toFixed(0)}% de los últimos 5 años.
          </p>
        </Tarjeta>
      </div>

      <p style={{ marginTop: 16 }}>
        <small>
          Herramienta informativa basada en datos históricos. No es una recomendación de compra o venta.
        </small>
      </p>
    </div>
  );
}

export default PanelDolar;