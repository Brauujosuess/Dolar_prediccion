import { useEffect, useState } from "react";
import "./Dolar.css";
import PanelDolar from "./PanelDolar";
import DivisasMetales from "./DivisasMetales";
import GraficaDolar from "./GraficaDolar";
import Alertas from "./Alertas";
import Herramientas from "./Herramientas";
import ConversorDivisas from "./ConversorDivisas";
import Ajustes from "./Ajustes";

function Dolar() {
  const [seccion, setSeccion] = useState("inicio");
  const [tema, setTema] = useState(() => localStorage.getItem("dx-tema") || "light");

  useEffect(() => {
    localStorage.setItem("dx-tema", tema);
    document.documentElement.setAttribute("data-theme", tema);
  }, [tema]);

  return (
    <div className="dx-app">
      <header className="dx-header dx-header-nav">
        <div className="dx-brand">
          <div className="dx-logo">$</div>
          <div>
            <h1 className="dx-brand-title">Dólar MX</h1>
            <div className="dx-brand-sub">Tipo de cambio FIX · Banxico</div>
          </div>
        </div>

        <nav className="dx-tabs dx-main-tabs" aria-label="Secciones principales">
          <button
            type="button"
            className={`dx-tab ${seccion === "inicio" ? "dx-tab-on" : ""}`}
            onClick={() => setSeccion("inicio")}
          >
            Inicio
          </button>
          <button
            type="button"
            className={`dx-tab ${seccion === "calculadora" ? "dx-tab-on" : ""}`}
            onClick={() => setSeccion("calculadora")}
          >
            Calculadora
          </button>
          <button
            type="button"
            className={`dx-tab ${seccion === "conversor" ? "dx-tab-on" : ""}`}
            onClick={() => setSeccion("conversor")}
          >
            Conversor
          </button>
          <button
            type="button"
            className={`dx-tab ${seccion === "ajustes" ? "dx-tab-on" : ""}`}
            onClick={() => setSeccion("ajustes")}
          >
            Ajustes
          </button>
        </nav>
      </header>

      <main className="dx-stack">
        {seccion === "inicio" && (
          <>
            <PanelDolar />
            <DivisasMetales />
            <GraficaDolar />
            <Alertas />
          </>
        )}
        {seccion === "calculadora" && <Herramientas />}
        {seccion === "conversor" && <ConversorDivisas />}
        {seccion === "ajustes" && <Ajustes tema={tema} setTema={setTema} />}
      </main>

      <footer className="dx-footer">
        Herramienta informativa basada en datos históricos de Banxico. No es una predicción ni una
        recomendación de compra o venta.
      </footer>
    </div>
  );
}

export default Dolar;