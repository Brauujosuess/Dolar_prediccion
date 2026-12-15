import { useEffect, useState } from "react";
import { API } from "./config";
import Aviso from "./Aviso";

const peso = (n) =>
  n == null ? "—" : `$${n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const OPCIONES_METALES = [
  { id: "oro-24k", nombre: "Oro 24k (99.9% puro)", metal: "oro", factor: 1.0 },
  { id: "oro-18k", nombre: "Oro 18k (75.0% oro)", metal: "oro", factor: 0.75 },
  { id: "oro-14k", nombre: "Oro 14k (58.5% oro · Estándar)", metal: "oro", factor: 0.585 },
  { id: "oro-10k", nombre: "Oro 10k (41.7% oro)", metal: "oro", factor: 0.417 },
  { id: "plata", nombre: "Plata pura (.999)", metal: "plata", factor: 1.0 },
];

const FACTOR_CAMBIO_METAL = 0.80;

function Herramientas() {
  const [panel, setPanel] = useState(null);
  const [divisasData, setDivisasData] = useState(null);
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);

  // Estados Calculadora de Divisas
  const [divisaSel, setDivisaSel] = useState("USD");
  const [montoDivisa, setMontoDivisa] = useState("100");

  // Estados Calculadora de Metales
  const [metalSel, setMetalSel] = useState("oro-14k");
  const [gramosMetal, setGramosMetal] = useState("5");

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
      <Aviso tipo="error" titulo="No se pudieron cargar las calculadoras" onReintentar={reintentar}>
        No hay conexión con el servidor. Vuelve a intentarlo.
      </Aviso>
    );
  }
  if (!panel || !divisasData) {
    return <Aviso tipo="cargando" titulo="Cargando calculadoras..." />;
  }

  // 1. Semáforo de decisión del Dólar
  const { precio, medias } = panel;
  const dist20 = medias.dist_m20_pct;

  let decision = {
    clase: "dx-decision-mid",
    icono: "🟡",
    titulo: "Dólar en rango normal",
    texto: "Está muy cerca de su promedio del último mes. Compra normal si lo necesitas hoy.",
  };
  if (dist20 <= -0.8) {
    decision = {
      clase: "dx-decision-good",
      icono: "🟢",
      titulo: "Buen momento para comprar dólares",
      texto: `Está ${Math.abs(dist20).toFixed(1)}% más barato que su promedio de los últimos 20 días.`,
    };
  } else if (dist20 >= 0.8) {
    decision = {
      clase: "dx-decision-high",
      icono: "🔴",
      titulo: "Dólar caro hoy · espera si puedes",
      texto: `Está ${dist20.toFixed(1)}% por encima de su promedio del último mes.`,
    };
  }

  // 2. Lógica Calculadora de Divisas (soporta todas las monedas de /api/divisas)
  const listaDivisas = divisasData.divisas || [];
  const monedaObj =
    listaDivisas.find((d) => d.codigo === divisaSel) ||
    listaDivisas[0] || { codigo: "USD", nombre: "Dólar estadounidense", bandera: "🇺🇸", precio_mxn: precio, unidad: 1 };

  const unidad = monedaObj.unidad || 1;
  const precioPorUnidad = monedaObj.precio_mxn / unidad;
  const cantDivisa = Math.max(0, parseFloat(montoDivisa) || 0);

  const costoOficial = cantDivisa * precioPorUnidad;
  const costoTarjeta = costoOficial * 1.025; // +2.5% comisión bancaria est.
  const costoVentanilla = costoOficial * 1.045; // +4.5% casa de cambio est.

  // 3. Lógica Calculadora de Metales (Oro 24k/18k/14k/10k y Plata)
  const listaMetales = divisasData.metales || [];
  const oro = listaMetales.find(
    (m) => m.codigo?.toUpperCase() === "XAU" || m.nombre?.toLowerCase().includes("oro")
  );
  const plata = listaMetales.find(
    (m) => m.codigo?.toUpperCase() === "XAG" || m.nombre?.toLowerCase().includes("plata")
  );

  const opcionMetal = OPCIONES_METALES.find((o) => o.id === metalSel) || OPCIONES_METALES[2];
  const gramoBase = opcionMetal.metal === "oro" ? oro?.mxn_gramo : plata?.mxn_gramo;
  const cantGramos = Math.max(0, parseFloat(gramosMetal) || 0);

  const valorMetalPuro = gramoBase != null ? gramoBase * opcionMetal.factor * cantGramos : null;
  const valorCambioMetal = valorMetalPuro != null ? valorMetalPuro * FACTOR_CAMBIO_METAL : null;

  return (
    <div className="dx-stack">
      {/* Semáforo de oportunidad USD */}
      <div className={`dx-card dx-decision ${decision.clase}`}>
        <div className="dx-decision-head">
          <span aria-hidden="true">{decision.icono}</span>
          <strong>{decision.titulo}</strong>
        </div>
        <p>{decision.texto}</p>
      </div>

      {/* Apartado 1: Calculadora de Divisas */}
      <div className="dx-card">
        <h3 className="dx-card-title">Calculadora de divisas ({monedaObj.codigo} → MXN)</h3>
        <p className="dx-muted" style={{ marginBottom: "12px" }}>
          Elige la moneda y compara el precio oficial contra tarjeta o ventanilla.
        </p>

        <div className="dx-price-form" style={{ marginBottom: "14px" }}>
          <select
            className="dx-select"
            aria-label="Seleccionar divisa"
            value={monedaObj.codigo}
            onChange={(e) => setDivisaSel(e.target.value)}
          >
            {listaDivisas.map((d) => (
              <option key={d.codigo} value={d.codigo}>
                {d.bandera} {d.codigo} — {d.nombre}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            step="1"
            className="dx-input"
            aria-label="Cantidad de moneda"
            value={montoDivisa}
            onChange={(e) => setMontoDivisa(e.target.value)}
            placeholder="Ej. 100"
          />
        </div>

        <div className="dx-real-grid">
          <div className="dx-real-item">
            <span>Referencia oficial</span>
            <strong>{peso(costoOficial)}</strong>
            <small>
              1 {monedaObj.codigo} = ${precioPorUnidad.toFixed(unidad > 1 ? 4 : 2)} MXN
            </small>
          </div>
          <div className="dx-real-item dx-real-item-main">
            <span>Pago con tarjeta MX</span>
            <strong>{peso(costoTarjeta)}</strong>
            <small>Est. +2.5% comisión banco</small>
          </div>
          <div className="dx-real-item">
            <span>Ventanilla / Efectivo</span>
            <strong>{peso(costoVentanilla)}</strong>
            <small>Est. +4.5% casa de cambio</small>
          </div>
        </div>
      </div>

      {/* Apartado 2: Calculadora de Metales (Oro y Plata) */}
      <div className="dx-card">
        <h3 className="dx-card-title">Calculadora de metales (Oro y Plata)</h3>
        <p className="dx-muted" style={{ marginBottom: "12px" }}>
          Calcula el valor por peso de joyería o piezas de inversión en pesos mexicanos.
        </p>

        <div className="dx-price-form" style={{ marginBottom: "14px" }}>
          <select
            className="dx-select"
            aria-label="Seleccionar metal o kilataje"
            value={metalSel}
            onChange={(e) => setMetalSel(e.target.value)}
          >
            {OPCIONES_METALES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            step="0.1"
            className="dx-input"
            aria-label="Peso en gramos"
            value={gramosMetal}
            onChange={(e) => setGramosMetal(e.target.value)}
            placeholder="Gramos (ej. 5)"
          />
        </div>

        <div className="dx-real-grid dx-real-grid-2">
          <div className="dx-real-item">
            <span>Valor del metal fino</span>
            <strong>{peso(valorMetalPuro)}</strong>
            <small>
              {gramoBase != null
                ? `${peso(gramoBase * opcionMetal.factor)} / gramo hoy`
                : "Sin cotización"}
            </small>
          </div>
          <div className="dx-real-item dx-real-item-gold">
            <span>Pago estimado en cambio / empeño</span>
            <strong>{peso(valorCambioMetal)}</strong>
            <small>Referencia ~80% tras margen de fundición</small>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Herramientas;