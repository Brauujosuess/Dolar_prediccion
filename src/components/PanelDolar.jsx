import { useEffect, useState } from "react";
import { API } from "./config";
import Aviso from "./Aviso";

const signo = (n) => (n > 0 ? "+" : "");
const fechaLarga = (f) =>
  new Date(`${f}T12:00:00`).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });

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
  const posicion = Math.min(100, Math.max(0, ultimo_anio.posicion_pct));
  const percentil = Math.min(100, Math.max(0, volatilidad.percentil_5_anios));
  const chip = (n) => (n >= 0 ? "dx-chip dx-chip-high" : "dx-chip dx-chip-low");

  return (
    <div className="dx-stack">
      <div className="dx-card dx-hero">
        <div className="dx-hero-label">Dólar FIX · pesos por dólar</div>
        <div className="dx-hero-price">
          ${precio.toFixed(4)}
          <small>MXN</small>
        </div>
        <div className="dx-hero-row">
          <span className="dx-pill">
            {cambio_1d_pct >= 0 ? "▲" : "▼"} {signo(cambio_1d_pct)}
            {cambio_1d_pct.toFixed(2)}% vs. día anterior
          </span>
          <span className="dx-hero-date">Dato de Banxico del {fechaLarga(fecha)}</span>
        </div>
      </div>

      <div className="dx-grid dx-grid-3">
        <div className="dx-card">
          <h3 className="dx-card-title">¿Caro o barato hoy?</h3>
          <div className="dx-row">
            <div className="dx-row-label">
              Vs. promedio de 20 días <small>${medias.m20.toFixed(2)}</small>
            </div>
            <span className={chip(medias.dist_m20_pct)}>
              {signo(medias.dist_m20_pct)}{medias.dist_m20_pct.toFixed(1)}%
            </span>
          </div>
          <div className="dx-row">
            <div className="dx-row-label">
              Vs. promedio de 60 días <small>${medias.m60.toFixed(2)}</small>
            </div>
            <span className={chip(medias.dist_m60_pct)}>
              {signo(medias.dist_m60_pct)}{medias.dist_m60_pct.toFixed(1)}%
            </span>
          </div>
          <div className="dx-bar-wrap">
            <div className="dx-bar">
              <div className="dx-bar-marker" style={{ left: `${posicion}%` }} />
            </div>
            <div className="dx-bar-labels">
              <span>${ultimo_anio.min.toFixed(2)}</span>
              <span>Rango del último año</span>
              <span>${ultimo_anio.max.toFixed(2)}</span>
            </div>
            <p className="dx-bar-text">
              Hoy está en el <strong>{ultimo_anio.posicion_pct.toFixed(0)}%</strong> de ese rango.
            </p>
          </div>
        </div>

        <div className="dx-card">
          <h3 className="dx-card-title">Rango esperado</h3>
          {rangos.map((r) => (
            <div className="dx-range" key={r.dias}>
              <div className="dx-range-label">En {r.dias} días</div>
              <div className="dx-range-value">
                ${r.bajo.toFixed(2)}<span>–</span>${r.alto.toFixed(2)}
              </div>
            </div>
          ))}
          <p className="dx-muted">Con ~80% de probabilidad histórica. No indica hacia dónde irá el dólar.</p>
        </div>

        <div className="dx-card">
          <h3 className="dx-card-title">Nivel de riesgo</h3>
          <span className={`dx-badge dx-badge-${volatilidad.nivel}`}>
            <i />
            Semana {volatilidad.nivel}
          </span>
          <p className="dx-risk-text">
            Movimiento diario típico: <strong>{volatilidad.diaria_pct.toFixed(2)}%</strong>
            <br />
            Más volátil que el {percentil.toFixed(0)}% de los últimos 5 años.
          </p>
          <div className="dx-bar-wrap">
            <div className="dx-bar">
              <div className="dx-bar-marker" style={{ left: `${percentil}%` }} />
            </div>
            <div className="dx-bar-labels">
              <span>Tranquila</span>
              <span>Normal</span>
              <span>Volátil</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PanelDolar;