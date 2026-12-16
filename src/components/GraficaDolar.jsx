import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const API = import.meta.env.VITE_API_URL || "http://localhost:3001";

const DIVISAS_GRAFICA = [
  { codigo: "USD", label: "🇺🇸 USD · Dólar", corto: "Dólar" },
  { codigo: "EUR", label: "🇪🇺 EUR · Euro", corto: "Euro" },
  { codigo: "GBP", label: "🇬🇧 GBP · Libra", corto: "Libra" },
  { codigo: "CAD", label: "🇨🇦 CAD · Dólar can.", corto: "CAD" },
  { codigo: "JPY", label: "🇯🇵 JPY · 100 Yenes", corto: "100 Yenes" },
  { codigo: "CNY", label: "🇨🇳 CNY · Yuan", corto: "Yuan" },
];

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function fechaCorta(iso) {
  const [, m, d] = iso.split("-");
  return `${Number(d)} ${MESES[Number(m) - 1]}`;
}

function fechaLarga(iso) {
  const [y, m, d] = iso.split("-");
  return `${Number(d)} de ${MESES[Number(m) - 1]} de ${y}`;
}

function sumarDiasHabiles(iso, dias) {
  const d = new Date(iso + "T12:00:00");
  let agregados = 0;
  while (agregados < dias) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) agregados++;
  }
  return d.toISOString().slice(0, 10);
}

function GraficaDolar() {
  const [divisa, setDivisa] = useState("USD");
  const [diario, setDiario] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const infoDivisa = DIVISAS_GRAFICA.find((d) => d.codigo === divisa) || DIVISAS_GRAFICA[0];

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError(null);

    fetch(`${API}/api/divisas/historial/${divisa}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((datos) => {
        if (!cancelado) {
          setDiario(Array.isArray(datos) ? datos : []);
          setCargando(false);
        }
      })
      .catch((err) => {
        if (!cancelado) {
          setError(err.message);
          setCargando(false);
        }
      });

    return () => {
      cancelado = true;
    };
  }, [divisa]);

  const { serieGrafica, dominioY } = useMemo(() => {
    if (diario.length < 70) return { serieGrafica: [], dominioY: ["auto", "auto"] };

    // Calcular EWMA para el cono de rango esperado (80% probabilidad histórica)
    const precios = diario.map((d) => d.valor);
    const ret = [0];
    for (let i = 1; i < precios.length; i++) {
      ret.push(Math.log(precios[i] / precios[i - 1]));
    }
    let varianza = ret[1] * ret[1];
    for (let i = 1; i < precios.length; i++) {
      varianza = 0.94 * varianza + 0.06 * ret[i] * ret[i];
    }
    const sigmaHoy = Math.sqrt(varianza);
    const Z80 = 1.2816;

    // Tomar últimos ~252 días hábiles (1 año)
    const inicio = Math.max(60, diario.length - 252);
    const puntos = [];

    for (let i = inicio; i < diario.length; i++) {
      const slice20 = precios.slice(i - 19, i + 1);
      const slice60 = precios.slice(i - 59, i + 1);
      const m20 = slice20.reduce((a, b) => a + b, 0) / slice20.length;
      const m60 = slice60.reduce((a, b) => a + b, 0) / slice60.length;

      const esUltimo = i === diario.length - 1;
      puntos.push({
        fecha: diario[i].fecha,
        precio: diario[i].valor,
        m20: Number(m20.toFixed(4)),
        m60: Number(m60.toFixed(4)),
        rango: esUltimo ? [diario[i].valor, diario[i].valor] : null,
      });
    }

    // Proyección de próximos 20 días hábiles
    const ultimo = diario[diario.length - 1];
    for (let step = 1; step <= 20; step++) {
      const fFut = sumarDiasHabiles(ultimo.fecha, step);
      const bajo = ultimo.valor * Math.exp(-Z80 * sigmaHoy * Math.sqrt(step));
      const alto = ultimo.valor * Math.exp(Z80 * sigmaHoy * Math.sqrt(step));
      puntos.push({
        fecha: fFut,
        precio: null,
        m20: null,
        m60: null,
        rango: [Number(bajo.toFixed(4)), Number(alto.toFixed(4))],
      });
    }

    const todosValores = puntos.flatMap((p) => [
      p.precio,
      p.m20,
      p.m60,
      ...(p.rango || []),
    ]).filter((v) => typeof v === "number" && !isNaN(v));

    const minVal = Math.min(...todosValores);
    const maxVal = Math.max(...todosValores);
    const margen = (maxVal - minVal) * 0.12 || 0.5;

    return {
      serieGrafica: puntos,
      dominioY: [
        Number(Math.max(0, minVal - margen).toFixed(2)),
        Number((maxVal + margen).toFixed(2)),
      ],
    };
  }, [diario]);

  return (
    <section className="dx-card">
      <div className="dx-card-head">
        <div>
          <h2 className="dx-section-title">Último año y rango esperado ({infoDivisa.codigo})</h2>
          <p className="dx-muted">
            La zona azul de la derecha es el rango probable de los próximos 20 días hábiles.
          </p>
        </div>

        <select
          className="dx-select"
          style={{ width: "auto", minWidth: "180px", minHeight: "40px" }}
          value={divisa}
          onChange={(e) => setDivisa(e.target.value)}
          aria-label="Seleccionar divisa para la gráfica"
        >
          {DIVISAS_GRAFICA.map((d) => (
            <option key={d.codigo} value={d.codigo}>
              {d.label}
            </option>
          ))}
        </select>
      </div>

      {cargando && <p className="dx-muted" style={{ padding: "40px 0", textAlign: "center" }}>Cargando historial de {infoDivisa.corto}...</p>}

      {error && (
        <div className="dx-info-box" style={{ marginTop: "12px" }}>
          No se pudo cargar la gráfica de {infoDivisa.corto}: {error}
        </div>
      )}

      {!cargando && !error && serieGrafica.length > 0 && (
        <div className="dx-chart">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={serieGrafica} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--dx-border)" />
              <XAxis
                dataKey="fecha"
                tickFormatter={fechaCorta}
                minTickGap={38}
                tick={{ fill: "var(--dx-muted)", fontSize: 12 }}
                axisLine={{ stroke: "var(--dx-border)" }}
                tickLine={false}
              />
              <YAxis
                domain={dominioY}
                tickFormatter={(v) => `$${v.toFixed(v < 10 ? 2 : 0)}`}
                width={52}
                tick={{ fill: "var(--dx-muted)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                labelFormatter={fechaLarga}
                contentStyle={{
                  backgroundColor: "var(--dx-card)",
                  borderColor: "var(--dx-border)",
                  borderRadius: "12px",
                  color: "var(--dx-text)",
                }}
                formatter={(value, name) => {
                  if (Array.isArray(value)) {
                    return [`$${value[0].toFixed(2)} – $${value[1].toFixed(2)}`, name];
                  }
                  return [`$${Number(value).toFixed(2)}`, name];
                }}
              />
              <Legend wrapperStyle={{ fontSize: "13px", paddingTop: "8px" }} />
              <Area
                type="monotone"
                dataKey="rango"
                name="Rango esperado (80%)"
                stroke="none"
                fill="#60a5fa"
                fillOpacity={0.32}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="precio"
                name={infoDivisa.corto}
                stroke="#1976d2"
                strokeWidth={2.2}
                dot={false}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="m20"
                name="Prom. 20 días"
                stroke="#f59e0b"
                strokeWidth={1.6}
                dot={false}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="m60"
                name="Prom. 60 días"
                stroke="#ef4444"
                strokeWidth={1.6}
                dot={false}
                connectNulls={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="dx-chart-note">
        No es una predicción de hacia dónde irá el tipo de cambio. {divisa === "JPY" ? "Cotización expresada por cada 100 yenes japoneses en MXN." : ""}
      </p>
    </section>
  );
}

export default GraficaDolar;