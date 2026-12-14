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

function GraficaDolar() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);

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

  const formatoPeso = (v) => (typeof v === "number" ? `$${v.toFixed(2)}` : v);

  return (
    <div style={{ marginBottom: 32 }}>
      <h2>Último año y rango esperado a 20 días</h2>
      <div style={{ width: "100%", height: 420 }}>
        <ResponsiveContainer>
          <ComposedChart data={datos} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="fecha" minTickGap={50} tick={{ fontSize: 12 }} />
            <YAxis
              domain={[(min) => Math.floor(min), (max) => Math.ceil(max)]}
              tickFormatter={(v) => `$${v}`}
            />
            <Tooltip
              formatter={(valor, nombre) =>
                Array.isArray(valor)
                  ? [`${formatoPeso(valor[0])} a ${formatoPeso(valor[1])}`, nombre]
                  : [formatoPeso(valor), nombre]
              }
            />
            <Legend />
            <Area
              type="monotone"
              dataKey="banda"
              name="Rango esperado (80%)"
              stroke="none"
              fill="#90caf9"
              fillOpacity={0.45}
              connectNulls
            />
            <Line type="monotone" dataKey="precio" name="Dólar" stroke="#1565c0" dot={false} strokeWidth={2} />
            <Line type="monotone" dataKey="m20" name="Promedio 20 días" stroke="#f9a825" dot={false} />
            <Line type="monotone" dataKey="m60" name="Promedio 60 días" stroke="#c62828" dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <small>
        La zona azul a la derecha es el rango donde el dólar estaría con ~80% de probabilidad histórica.
        No es una predicción de hacia dónde irá.
      </small>
    </div>
  );
}

export default GraficaDolar;