export default function Footer() {
  return (
    <div
      style={{
        borderTop: "1px solid var(--border)",
        padding: "14px 24px",
        display: "flex",
        justifyContent: "space-between",
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--faint)",
        background: "var(--bg)",
      }}
    >
      <div>spec·xlsx — local-only · 업로드 파일은 브라우저에서만 처리됩니다</div>
      <div style={{ display: "flex", gap: 24 }}>
        <span>OpenAPI 3.0 / 3.1 · Swagger 2.0</span>
        <span>·</span>
        <span>build 2026.05.02</span>
      </div>
    </div>
  );
}
