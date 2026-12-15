import { useEffect, useState } from "react";
import { API } from "./config";
import Aviso from "./Aviso";

const fmt = (n, dec = 2) =>
  n == null
    ? "—"
    : n.toLocaleString("es-MX", { minimumFractionDigits: dec, maximumFractionDigits: dec });

function ConversorDivisas() {
  const [panel, setPanel] = useState(null);
  const [divisasData, setDivisasData] = useState(null);
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);

  const [origen, setOrigen] = useState("USD");
  const [destino, setDestino] = useState("EUR");
  const [cantidad, setCantidad] = useState("100");

  const reintentar = () => {
    setError(false);
    setPanel(null);
    setDivisasData(null);
    setIntento((n) => n + 1);
  };

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/dolar/panel`).then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      }),
      fetch(`${API}/api/divisas`).then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      }),
    ])
      .then(([panelRes, divisasRes]) => {
        setPanel(panelRes);
        setDivisasData(divisasRes);
      })
      .catch(() => setError(true));
  }, [intento]);

  if (error) {
    return (
      <Aviso tipo="error" titulo="No se pudo cargar el conversor" onReintentar={reintentar}>
        No hay conexión con el servidor. Vuelve a intentarlo.
      </Aviso>
    );
  }
  if (!panel || !divisasData) {
    return <Aviso tipo="cargando" titulo="Cargando conversor de divisas..." />;
  }

  const listaApi = divisasData.divisas || [];
  const tieneUsd = listaApi.some((d) => d.codigo === "USD");

  const monedas = [
    { codigo: "MXN", nombre: "Peso mexicano", bandera: "🇲🇽", precio_mxn: 1, unidad: 1 },
    ...(tieneUsd
      ? []
      : [{ codigo: "USD", nombre: "Dólar estadounidense", bandera: "🇺🇸", precio_mxn: panel.precio, unidad: 1 }]),
    ...listaApi,
  ];

  const monedaOrigen = monedas.find((m) => m.codigo === origen) || monedas[1] || monedas[0];
  const monedaDestino = monedas.find((m) => m.codigo === destino) || monedas[2] || monedas[0];

  const mxnPorUnidadOrigen = monedaOrigen.precio_mxn / (monedaOrigen.unidad || 1);
  const mxnPorUnidadDestino = monedaDestino.precio_mxn / (monedaDestino.unidad || 1);

  const tasaDirecta = mxnPorUnidadOrigen / mxnPorUnidadDestino;
  const tasaInversa = mxnPorUnidadDestino / mxnPorUnidadOrigen;

  const montoNum = Math.max(0, parseFloat(cantidad) || 0);
  const resultado = montoNum * tasaDirecta;

  const decRes = resultado > 0 && resultado < 1 ? 4 : 2;
  const decTasa = tasaDirecta < 0.1 ? 5 : tasaDirecta < 10 ? 4 : 2;
  const decInv = tasaInversa < 0.1 ? 5 : tasaInversa < 10 ? 4 : 2;

  const invertir = () => {
    setOrigen(monedaDestino.codigo);
    setDestino(monedaOrigen.codigo);
  };

  return (
    <div className="dx-stack">
      <div className="dx-card">
        <h3 className="dx-card-title">
          Conversor de divisas ({monedaOrigen.codigo} ↔ {monedaDestino.codigo})
        </h3>
        <p className="dx-muted" style={{ marginBottom: "14px" }}>
          Cambia entre cualquier moneda tomando su cotización actual de mercado.
        </p>

        <div className="dx-field" style={{ marginBottom: "12px" }}>
          <span>Cantidad a convertir ({monedaOrigen.codigo})</span>
          <input
            type="number"
            min="0"
            step="any"
            className="dx-input"
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            placeholder="Ej. 100"
          />
        </div>

        <div className="dx-price-form" style={{ alignItems: "center", marginBottom: "16px" }}>
          <select
            className="dx-select"
            aria-label="Divisa de origen"
            value={monedaOrigen.codigo}
            onChange={(e) => setOrigen(e.target.value)}
          >
            {monedas.map((m) => (
              <option key={`o-${m.codigo}`} value={m.codigo}>
                De: {m.bandera} {m.codigo} — {m.nombre}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="dx-btn dx-btn-secondary"
            onClick={invertir}
            title="Invertir divisas"
            aria-label="Invertir divisas"
            style={{ flex: "0 0 auto", padding: "0 18px" }}
          >
            ⇄
          </button>

          <select
            className="dx-select"
            aria-label="Divisa de destino"
            value={monedaDestino.codigo}
            onChange={(e) => setDestino(e.target.value)}
          >
            {monedas.map((m) => (
              <option key={`d-${m.codigo}`} value={m.codigo}>
                A: {m.bandera} {m.codigo} — {m.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="dx-real-grid dx-real-grid-2">
          <div className="dx-real-item dx-real-item-main">
            <span>
              {fmt(montoNum)} {monedaOrigen.codigo} equivalen a
            </span>
            <strong>
              {fmt(resultado, decRes)} {monedaDestino.codigo}
            </strong>
            <small>
              1 {monedaOrigen.codigo} = {tasaDirecta.toFixed(decTasa)} {monedaDestino.codigo}
            </small>
          </div>

          <div className="dx-real-item">
            <span>Tipo de cambio inverso</span>
            <strong>
              1 {monedaDestino.codigo} = {tasaInversa.toFixed(decInv)} {monedaOrigen.codigo}
            </strong>
            <small>Referencia de mercado (Banxico / BCE)</small>
          </div>
        </div>
      </div>

      {/* Tabla rápida de equivalencias para la divisa elegida */}
      <div className="dx-card">
        <h3 className="dx-card-title">Equivalencias rápidas de {monedaOrigen.codigo}</h3>
        <div className="dx-quote-grid">
          {monedas
            .filter((m) => m.codigo !== monedaOrigen.codigo)
            .map((m) => {
              const mxnDest = m.precio_mxn / (m.unidad || 1);
              const val = (montoNum * mxnPorUnidadOrigen) / mxnDest;
              return (
                <div
                  className="dx-quote"
                  key={`eq-${m.codigo}`}
                  style={{ cursor: "pointer" }}
                  onClick={() => setDestino(m.codigo)}
                >
                  <div className="dx-quote-top">
                    <span className="dx-flag" aria-hidden="true">{m.bandera}</span>
                    <div>
                      <div className="dx-quote-name">{m.codigo}</div>
                      <div className="dx-quote-sub">{m.nombre}</div>
                    </div>
                  </div>
                  <div className="dx-quote-price" style={{ fontSize: "20px" }}>
                    {fmt(val, val > 0 && val < 1 ? 4 : 2)} <small className="dx-unit">{m.codigo}</small>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

export default ConversorDivisas;