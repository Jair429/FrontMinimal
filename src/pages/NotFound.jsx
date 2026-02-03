import { Link, useLocation } from "react-router-dom";

export default function NotFound() {
  const location = useLocation();

  return (
    <main
      style={{
        minHeight: "calc(100vh - 64px)",
        display: "grid",
        placeItems: "center",
        padding: "48px 20px",
        background: "var(--bg)",
        color: "var(--text)",
      }}
    >
      <div
        style={{
          width: "min(560px, 100%)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)",
          background: "var(--surface)",
          padding: "26px",
        }}
      >
        <div
          style={{
            fontSize: 12,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "var(--muted)",
          }}
        >
          404
        </div>

        <h1
          style={{
            margin: "10px 0 6px",
            fontSize: 22,
            letterSpacing: "-0.02em",
          }}
        >
          Página no encontrada
        </h1>

        <p style={{ margin: 0, color: "var(--muted)", lineHeight: 1.6 }}>
          No existe una ruta para <code>{location.pathname}</code>.
        </p>

        <div style={{ height: 1, background: "var(--border)", margin: "18px 0" }} />

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link
            to="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              height: 44,
              padding: "0 16px",
              borderRadius: 999,
              border: "1px solid var(--text)",
              background: "var(--text)",
              color: "var(--bg)",
              fontWeight: 600,
              letterSpacing: "0.02em",
              textDecoration: "none",
            }}
          >
            Volver al catálogo
          </Link>

          <Link
            to="/login"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              height: 44,
              padding: "0 16px",
              borderRadius: 999,
              border: "1px solid var(--border)",
              background: "transparent",
              color: "var(--text)",
              fontWeight: 600,
              letterSpacing: "0.02em",
              textDecoration: "none",
            }}
          >
            Iniciar sesión
          </Link>
        </div>
      </div>
    </main>
  );
}
