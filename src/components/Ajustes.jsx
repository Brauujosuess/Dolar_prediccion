function Ajustes({ tema, setTema }) {
  const recargarApp = () => {
    if ("caches" in window) {
      caches.keys().then((names) => {
        names.forEach((name) => caches.delete(name));
      });
    }
    window.location.reload();
  };

  return (
    <div className="dx-stack">
      <div className="dx-card">
        <h3 className="dx-card-title">Apariencia</h3>
        <p className="dx-muted" style={{ marginBottom: "14px" }}>
          Elige cómo prefieres visualizar Dólar MX. Tu preferencia se guarda en este dispositivo.
        </p>

        <div className="dx-real-grid dx-real-grid-2">
          <button
            type="button"
            className={`dx-theme-card ${tema === "light" ? "dx-theme-card-on" : ""}`}
            onClick={() => setTema("light")}
          >
            <span className="dx-theme-icon" aria-hidden="true">☀️</span>
            <div>
              <strong>Tema claro</strong>
              <small>Fondo luminoso ideal para el día</small>
            </div>
          </button>

          <button
            type="button"
            className={`dx-theme-card ${tema === "dark" ? "dx-theme-card-on" : ""}`}
            onClick={() => setTema("dark")}
          >
            <span className="dx-theme-icon" aria-hidden="true">🌙</span>
            <div>
              <strong>Tema oscuro</strong>
              <small>Descansa la vista en ambientes con poca luz</small>
            </div>
          </button>
        </div>
      </div>

      <div className="dx-card">
        <h3 className="dx-card-title">Aplicación y datos</h3>
        <div className="dx-row">
          <div className="dx-row-label">
            Actualizar aplicación
            <small>Limpia caché local y carga la versión más reciente</small>
          </div>
          <button type="button" className="dx-btn dx-btn-secondary" onClick={recargarApp}>
            Actualizar ahora
          </button>
        </div>
      </div>
    </div>
  );
}

export default Ajustes;