import { useEffect, useState } from "react";
import { API } from "./config";
import Aviso from "./Aviso";

const peso = (n, dec = 2) =>
  n == null ? "—" : `$${n.toLocaleString("es-MX", { minimumFractionDigits: dec, maximumFractionDigits: dec })}`;

const KILATES_ORO = [
  { id: "24k", nombre: "Oro 24k", pureza: "99.9% puro", factor: 1.0, uso: "Inversión / Lingotes" },
  { id: "18k", nombre: "Oro 18k", pureza: "75.0% oro", factor: 0.75, uso: "Joyería fina" },
  { id: "14k", nombre: "Oro 14k", pureza: "58.5% oro", factor: 0.585, uso: "Estándar México" },
  { id: "10k", nombre: "Oro 10k", pureza: "41.7% oro", factor: 0.417, uso: "Joyería comercial" },
];

const FACTOR_CAMBIO = 0.80;

function Cambio({ pct }) {
  if (pct == null) return <span className="dx-chg dx-chg-nd">Sin dato previo</span>;
  const sube = pct >= 0;
  return (
    <span className={`dx-chg ${sube ? "dx-chg-up" : "dx-chg-down"}`}>
      {sube ? "▲" : "▼"} {Math.abs(pct).toFixed(2)}%
    </span>
  );
}

function DivisasMetales() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);
  const [pestana, setPestana] = useState("divisas");

  const reintentar = () => {
    setError(false);
    setDatos(null);
    setIntento((n) => n + 1);
  };

  useEffect(() => {
    const cargar = () =>
      fetch(`${API}/api/divisas`)
        .then((r) => {
          if (!r.ok) throw new Error();
          return r.json();
        })
        .then((d) => {
          setDatos(d);
          setError(false);
        })
        .catch(() => setError(true));

    cargar();
    const timer = setInterval(cargar, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [intento]);

  if (error && !datos) {
    return (
      <Aviso tipo="error" titulo="No se pudieron cargar las divisas y metales" onReintentar={reintentar}>
        Revisa que el backend esté corriendo y vuelve a intentarlo.
      </Aviso>
    );
  }
  if (!datos) return <Aviso tipo="cargando" titulo="Cargando divisas y metales..." />;

  const { divisas, metales, referencias } = datos;

  const oro = metales.find(
    (m) => m.codigo?.toUpperCase() === "XAU" || m.nombre?.toLowerCase().includes("oro")
  );
  const gramo24k = oro?.mxn_gramo ?? null;

  return (
    <section className="dx-card">
      <div className="dx-card-head">
        <h2 className="dx-section-title">Divisas y metales</h2>
        <div className="dx-tabs" role="tablist">
          <button
            role="tab"
            aria-selected={pestana === "divisas"}
            className={`dx-tab ${pestana === "divisas" ? "dx-tab-on" : ""}`}
            onClick={() => setPestana("divisas")}
          >
            Divisas
          </button>
          <button
            role="tab"
            aria-selected={pestana === "metales"}
            className={`dx-tab ${pestana === "metales" ? "dx-tab-on" : ""}`}
            onClick={() => setPestana("metales")}
          >
            Oro y plata
          </button>
        </div>
      </div>

      {pestana === "divisas" && (
        <>
          <p className="dx-muted">Cuántos pesos mexicanos cuesta cada moneda.</p>
          {divisas.length === 0 ? (
            <Aviso tipo="info">Las divisas no están disponibles por el momento.</Aviso>
          ) : (
            <div className="dx-quote-grid">
              {divisas.map((d) => (
                <div className="dx-quote" key={d.codigo}>
                  <div className="dx-quote-top">
                    <span className="dx-flag" aria-hidden="true">{d.bandera}</span>
                    <div>
                      <div className="dx-quote-name">{d.codigo}</div>
                      <div className="dx-quote-sub">{d.unidad > 1 ? `${d.unidad} ` : ""}{d.nombre}</div>
                    </div>
                  </div>
                  <div className="dx-quote-price">{peso(d.precio_mxn, d.precio_mxn < 10 ? 3 : 2)}</div>
                  <Cambio pct={d.cambio_pct} />
                  <div className="dx-quote-src">{d.fuente}</div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {pestana === "metales" && (
        <>
          <p className="dx-muted">Precio internacional (spot) convertido a pesos.</p>
          {metales.length === 0 ? (
            <Aviso tipo="info">Los precios de oro y plata no están disponibles por el momento.</Aviso>
          ) : (
            <div className="dx-quote-grid dx-metal-grid">
              {metales.map((m) => (
                <div className="dx-quote dx-metal" key={m.codigo}>
                  <div className="dx-quote-top">
                    <span className="dx-flag" aria-hidden="true">{m.emoji}</span>
                    <div>
                      <div className="dx-quote-name">{m.nombre}</div>
                      <div className="dx-quote-sub">por onza troy</div>
                    </div>
                  </div>
                  <div className="dx-quote-price">{peso(m.mxn_onza)}</div>
                  <Cambio pct={m.cambio_pct} />
                  <div className="dx-metal-rows">
                    <div><span>Por gramo</span><strong>{peso(m.mxn_gramo)}</strong></div>
                    <div><span>En dólares</span><strong>US{peso(m.usd_onza)}</strong></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {gramo24k != null && (
            <div className="dx-refs">
              <h3 className="dx-card-title">Oro por kilataje (precio por gramo)</h3>
              <p className="dx-muted">
                Valor del metal fino y referencia estimada si vendes o empeñas joyería.
              </p>

              <div className="dx-quote-grid dx-karat-grid">
                {KILATES_ORO.map((k) => {
                  const valorPuro = gramo24k * k.factor;
                  const valorCambio = valorPuro * FACTOR_CAMBIO;
                  return (
                    <div className="dx-quote" key={k.id}>
                      <div className="dx-karat-head">
                        <div className="dx-quote-name">{k.nombre}</div>
                        <span className="dx-karat-badge">{k.pureza}</span>
                      </div>
                      <div className="dx-quote-price">
                        {peso(valorPuro)} <small className="dx-unit">/ g</small>
                      </div>
                      <Cambio pct={oro.cambio_pct} />
                      <div className="dx-metal-rows">
                        <div>
                          <span>Cambio / empeño est.</span>
                          <strong>{peso(valorCambio)}</strong>
                        </div>
                      </div>
                      <div className="dx-quote-src">{k.uso}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {(referencias.centenario_mxn || referencias.onza_plata_mxn) && (
            <div className="dx-refs">
              <h3 className="dx-card-title">Monedas de referencia</h3>
              {referencias.centenario_mxn && (
                <div className="dx-row">
                  <div className="dx-row-label">
                    Centenario <small>37.5 g de oro fino</small>
                  </div>
                  <strong>{peso(referencias.centenario_mxn)}</strong>
                </div>
              )}
              {referencias.onza_plata_mxn && (
                <div className="dx-row">
                  <div className="dx-row-label">
                    Libertad de plata 1 oz <small>1 onza de plata fina</small>
                  </div>
                  <strong>{peso(referencias.onza_plata_mxn)}</strong>
                </div>
              )}
              <p className="dx-muted">
                Es el valor del metal contenido. Al comprar o vender, el precio incluye el margen del vendedor.
              </p>
            </div>
          )}
        </>
      )}

      <p className="dx-legend">▲ rojo: sube de precio · ▼ verde: baja de precio. {datos.nota}</p>
    </section>
  );
}

export default DivisasMetales;