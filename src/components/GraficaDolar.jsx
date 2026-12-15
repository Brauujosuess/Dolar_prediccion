import { useEffect, useState } from "react";
import { API } from "./config";
import Aviso from "./Aviso";
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const DIAS_HISTORIAL = 252; // ~1 año de días hábiles
const DIAS_FUTURO = 20;
const Z80 = 1.2816;

function promedioMovil(valores, i, ventana) {
  if (i + 1 < ventana) return null;
  let suma = 0;
  for (let k = i - ventana + 1; k <= i; k++) suma += valores[k];
  return suma / ventana;
}

function siguienteDiaHabil(fechaTexto) {
  const d = new Date(fechaTexto + "T00:00:00Z");
  do {
    d.setUTCDate(d.getUTCDate() + 1);
  } while (d.getUTCDay() === 0 || d.getUTCDay() === 6);
  return d.toISOString().slice(0, 10);
}

export function construirDatos(diario, sigmaDiaria) {
  const valores = diario.map((d) => d.valor);
  const inicio = Math.max(0, diario.length - DIAS_HISTORIAL);

  const datos = [];
  for (let i = inicio; i < diario.length; i++) {
    datos.push({
      fecha: diario[i].fecha,
      precio: diario[i].valor,
      m20: promedioMovil(valores, i, 20),
      m60: promedioMovil(valores, i, 60),
    });
  }

  // La banda arranca en el último precio y se abre hacia el futuro
  const ultimo = datos[datos.length - 1];
  ultimo.banda = [ultimo.precio, ultimo.precio];

  let fecha = ultimo.fecha;
  for (let d = 1; d <= DIAS_FUTURO; d++) {
    fecha = siguienteDiaHabil(fecha);
    const amplitud = Z80 * sigmaDiaria * Math.sqrt(d);
    datos.push({
      fecha,
      banda: [ultimo.precio * Math.exp(-amplitud), ultimo.precio * Math.exp(amplitud)],
    });
  }
  return datos;
}

function useMovil(px = 600) {
  const consulta = `(max-width: ${px}px)`;
  const [movil, setMovil] = useState(() => window.matchMedia(consulta).matches);
  useEffect(() => {
    const q = window.matchMedia(consulta);
    const al = (e) => setMovil(e.matches);
    q.addEventListener("change", al);
    return () => q.removeEventListener("change", al);
  }, [consulta]);
  return movil;
}

const fechaCorta = (f) =>
  new Date(`${f}T12:00:00`).toLocaleDateString("es-MX", { day: "numeric", month: "short" });
const fechaLarga = (f) =>
  new Date(`${f}T12:00:00`).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });

function GraficaDolar() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);
  const movil = useMovil();

  const reintentar = () => {
    setError(false);
    setDatos(null);
    setIntento((n) => n + 1);
  };

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/dolar/diario`).then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      }),
      fetch(`${API}/api/dolar/panel`).then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      }),
    ])
      .then(([diario, panel]) => {
        const sigma = panel.volatilidad.diaria_pct / 100;
        setDatos(construirDatos(diario, sigma));
      })
      .catch(() => setError(true));
  }, [intento]);

  if (error) {
    return (
      <Aviso tipo="error" titulo="No se pudo cargar la gráfica" onReintentar={reintentar}>
        No hay conexión con el servidor. Revisa que el backend esté corriendo y vuelve a intentarlo.
      </Aviso>
    );
  }
  if (!datos) return <Aviso tipo="cargando" titulo="Cargando gráfica..." />;

  const peso = (v) => (typeof v === "number" ? `$${v.toFixed(2)}` : v);
  const tam = movil ? 11 : 12;

  return (
    <section className="dx-card">
      <h2 className="dx-section-title">Último año y rango esperado</h2>
      <p className="dx-muted">La zona azul de la derecha es el rango probable de los próximos 20 días hábiles.</p>

      <div className="dx-chart">
        <ResponsiveContainer>
          <ComposedChart data={datos} margin={{ top: 8, right: movil ? 4 : 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e3e9f1" />
            <XAxis
              dataKey="fecha"
              tickFormatter={fechaCorta}
              minTickGap={movil ? 36 : 56}
              tick={{ fontSize: tam, fill: "#6b7a8c" }}
              tickLine={false}
            />
            <YAxis
              width={movil ? 40 : 52}
              domain={[(min) => Math.floor(min), (max) => Math.ceil(max)]}
              tickFormatter={(v) => `$${v}`}
              tick={{ fontSize: tam, fill: "#6b7a8c" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              labelFormatter={fechaLarga}
              formatter={(valor, nombre) =>
                Array.isArray(valor) ? [`${peso(valor[0])} a ${peso(valor[1])}`, nombre] : [peso(valor), nombre]
              }
              contentStyle={{ borderRadius: 12, border: "1px solid #e3e9f1", fontSize: 13 }}
            />
            <Legend wrapperStyle={{ fontSize: tam, paddingTop: 8 }} />
            <Area type="monotone" dataKey="banda" name="Rango esperado (80%)" stroke="none"
              fill="#90caf9" fillOpacity={0.5} connectNulls />
            <Line type="monotone" dataKey="precio" name="Dólar" stroke="#1565c0" dot={false} strokeWidth={2.5} />
            <Line type="monotone" dataKey="m20" name="Prom. 20 días" stroke="#f9a825" dot={false} strokeWidth={1.5} />
            <Line type="monotone" dataKey="m60" name="Prom. 60 días" stroke="#c62828" dot={false} strokeWidth={1.5} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <p className="dx-chart-note">No es una predicción de hacia dónde irá el dólar.</p>
    </section>
  );
}

export default GraficaDolar;