import { useEffect, useState } from "react";
import "./Dolar.css";
import PanelDolar from "./PanelDolar";
import DivisasMetales from "./DivisasMetales";
import GraficaDolar from "./GraficaDolar";
import Alertas from "./Alertas";
import Herramientas from "./Herramientas";
import ConversorDivisas from "./ConversorDivisas";
import Ajustes from "./Ajustes";

const SECCIONES_PRINCIPALES = [
  {
    id: "inicio",
    label: "Inicio",
    icono: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5z" />
      </svg>
    ),
  },
  {
    id: "grafica",
    label: "Gráfica e historial",
    icono: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
  },
  {
    id: "alertas",
    label: "Alertas",
    icono: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    ),
  },
  {
    id: "calculadora",
    label: "Calculadora",
    icono: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="2" width="16" height="20" rx="2" />
        <line x1="8" y1="6" x2="16" y2="6" />
        <line x1="8" y1="10" x2="8" y2="10.01" />
        <line x1="12" y1="10" x2="12" y2="10.01" />
        <line x1="16" y1="10" x2="16" y2="10.01" />
        <line x1="8" y1="14" x2="8" y2="14.01" />
        <line x1="12" y1="14" x2="12" y2="14.01" />
        <line x1="16" y1="14" x2="16" y2="14.01" />
        <line x1="8" y1="18" x2="12" y2="18" />
        <line x1="16" y1="18" x2="16" y2="18.01" />
      </svg>
    ),
  },
  {
    id: "conversor",
    label: "Conversor de divisas",
    icono: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="17 1 21 5 17 9" />
        <path d="M3 11V9a4 4 0 0 1 4-4h14" />
        <polyline points="7 23 3 19 7 15" />
        <path d="M21 13v2a4 4 0 0 1-4 4H3" />
      </svg>
    ),
  },
];

const SECCION_AJUSTES = {
  id: "ajustes",
  label: "Ajustes",
  icono: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
};

function Dolar() {
  const [seccion, setSeccion] = useState("inicio");
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [tema, setTema] = useState(() => localStorage.getItem("dx-tema") || "light");

  useEffect(() => {
    localStorage.setItem("dx-tema", tema);
    document.documentElement.setAttribute("data-theme", tema);
  }, [tema]);

  useEffect(() => {
    document.body.style.overflow = drawerAbierto ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerAbierto]);

  const elegirSeccion = (id) => {
    setSeccion(id);
    setDrawerAbierto(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="dx-app">
      <header className="dx-header dx-header-yt">
        <div className="dx-header-left">
          <button
            type="button"
            className="dx-yt-burger"
            aria-label="Abrir menú lateral"
            aria-expanded={drawerAbierto}
            onClick={() => setDrawerAbierto(true)}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <div className="dx-brand" onClick={() => elegirSeccion("inicio")} style={{ cursor: "pointer" }}>
            <div className="dx-logo">$</div>
            <div>
              <h1 className="dx-brand-title">
                Dólar <sup className="dx-brand-sup">MX</sup>
              </h1>
              <div className="dx-brand-sub">Tipo de cambio FIX · Banxico</div>
            </div>
          </div>
        </div>

        {/* Accesos directos compactos arriba a la derecha */}
        <div className="dx-header-actions">
          <button
            type="button"
            className={`dx-icon-pill ${seccion === "grafica" ? "dx-icon-pill-on" : ""}`}
            onClick={() => elegirSeccion("grafica")}
            title="Ver gráfica anual"
            aria-label="Ver gráfica anual"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
            <span>Gráfica</span>
          </button>

          <button
            type="button"
            className={`dx-icon-pill ${seccion === "alertas" ? "dx-icon-pill-on" : ""}`}
            onClick={() => elegirSeccion("alertas")}
            title="Configurar alertas"
            aria-label="Configurar alertas"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span>Alertas</span>
          </button>
        </div>
      </header>

      {drawerAbierto && (
        <div
          className="dx-drawer-backdrop"
          onClick={() => setDrawerAbierto(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`dx-drawer ${drawerAbierto ? "dx-drawer-open" : ""}`}
        aria-label="Menú de navegación"
      >
        <div className="dx-drawer-head">
          <button
            type="button"
            className="dx-yt-burger"
            aria-label="Cerrar menú lateral"
            onClick={() => setDrawerAbierto(false)}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <div className="dx-brand" onClick={() => elegirSeccion("inicio")} style={{ cursor: "pointer" }}>
            <div className="dx-logo dx-logo-sm">$</div>
            <span className="dx-brand-title" style={{ fontSize: "19px" }}>
              Dólar <sup className="dx-brand-sup">MX</sup>
            </span>
          </div>
        </div>

        <nav className="dx-drawer-list">
          {SECCIONES_PRINCIPALES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`dx-drawer-item ${seccion === item.id ? "dx-drawer-item-on" : ""}`}
              onClick={() => elegirSeccion(item.id)}
            >
              <span className="dx-drawer-icon">{item.icono}</span>
              <span>{item.label}</span>
            </button>
          ))}

          <hr className="dx-drawer-divider" />

          <div className="dx-drawer-section-label">Configuración</div>

          <button
            type="button"
            className={`dx-drawer-item ${seccion === SECCION_AJUSTES.id ? "dx-drawer-item-on" : ""}`}
            onClick={() => elegirSeccion(SECCION_AJUSTES.id)}
          >
            <span className="dx-drawer-icon">{SECCION_AJUSTES.icono}</span>
            <span>{SECCION_AJUSTES.label}</span>
          </button>
        </nav>
      </aside>

      <main className="dx-stack">
        {seccion === "inicio" && (
          <>
            <PanelDolar />
            <DivisasMetales />
          </>
        )}
        {seccion === "grafica" && <GraficaDolar />}
        {seccion === "alertas" && <Alertas />}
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