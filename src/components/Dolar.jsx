import "./Dolar.css";
import PanelDolar from "./PanelDolar";
import DivisasMetales from "./DivisasMetales";
import GraficaDolar from "./GraficaDolar";
import Alertas from "./Alertas";

function Dolar() {
  return (
    <div className="dx-app">
      <header className="dx-header">
        <div className="dx-logo">$</div>
        <div>
          <h1 className="dx-brand-title">Dólar MX</h1>
          <div className="dx-brand-sub">Tipo de cambio FIX · Banxico</div>
        </div>
      </header>

      <main className="dx-stack">
        <PanelDolar />
        <DivisasMetales />
        <GraficaDolar />
        <Alertas />
      </main>

      <footer className="dx-footer">
        Herramienta informativa basada en datos históricos de Banxico. No es una predicción ni una
        recomendación de compra o venta.
      </footer>
    </div>
  );
}

export default Dolar;