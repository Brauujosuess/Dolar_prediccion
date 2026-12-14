import PanelDolar from "./PanelDolar";
import GraficaDolar from "./GraficaDolar";
import Alertas from "./Alertas";

function Dolar() {
  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: 16 }}>
      <PanelDolar />
      <GraficaDolar />
      <Alertas />
    </div>
  );
}

export default Dolar;
