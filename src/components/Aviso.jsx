// Mensajes de error, éxito, información y carga con estilo
const ESTILOS = {
  error: { fondo: "#fdecea", borde: "#f1b0ad", texto: "#7a1a17", icono: "⚠️" },
  exito: { fondo: "#e8f5e9", borde: "#a5d6a7", texto: "#1b5e20", icono: "✅" },
  info: { fondo: "#e3f2fd", borde: "#90caf9", texto: "#0d3c6e", icono: "ℹ️" },
  cargando: { fondo: "#f5f5f5", borde: "#e0e0e0", texto: "#424242", icono: null },
};

function Aviso({ tipo = "info", titulo, children, onReintentar }) {
  const e = ESTILOS[tipo] || ESTILOS.info;

  return (
    <div
      role={tipo === "error" ? "alert" : "status"}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 12,
        background: e.fondo,
        border: `1px solid ${e.borde}`,
        borderLeft: `5px solid ${e.borde}`,
        color: e.texto,
        borderRadius: 8,
        padding: "12px 16px",
        margin: "12px 0",
        textAlign: "left",
        lineHeight: 1.4,
      }}
    >
      <style>{`@keyframes aviso-giro { to { transform: rotate(360deg); } }`}</style>

      {tipo === "cargando" ? (
        <span
          aria-hidden="true"
          style={{
            width: 18,
            height: 18,
            marginTop: 2,
            flexShrink: 0,
            border: "3px solid #bdbdbd",
            borderTopColor: "#1565c0",
            borderRadius: "50%",
            animation: "aviso-giro 0.8s linear infinite",
          }}
        />
      ) : (
        <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1.2 }}>{e.icono}</span>
      )}

      <div style={{ flex: 1 }}>
        {titulo && <div style={{ fontWeight: "bold" }}>{titulo}</div>}
        {children && <div style={{ fontSize: 14, marginTop: titulo ? 2 : 0 }}>{children}</div>}
        {onReintentar && (
          <button
            onClick={onReintentar}
            style={{
              marginTop: 10,
              padding: "6px 14px",
              fontSize: 14,
              cursor: "pointer",
              border: `1px solid ${e.texto}`,
              background: "#fff",
              color: e.texto,
              borderRadius: 6,
            }}
          >
            Reintentar
          </button>
        )}
      </div>
    </div>
  );
}

export default Aviso;
