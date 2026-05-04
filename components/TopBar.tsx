"use client";

import { useSpecStore } from "@/lib/store";

export default function TopBar() {
  const spec = useSpecStore((s) => s.spec);
  const apiState = !!spec;
  const time = "2026-05-02 14:32:08";

  return (
    <div className="topbar">
      <div className="brand">
        <div className="brand-mark"></div>
        <div className="brand-name">
          spec<span className="dot">·</span>xlsx
        </div>
        <div style={{ marginLeft: 16, color: "var(--faint)", fontSize: 12 }}>
          OpenAPI → Korean SI Spec
        </div>
      </div>
      <div className="topbar-meta">
        <span className="pill">
          <span className="ok"></span>
          <span>v0.4.2</span>
        </span>
        <span>{time} KST</span>
        <span style={{ color: apiState ? "var(--accent)" : "var(--faint)" }}>
          {apiState ? "● spec loaded" : "○ no spec"}
        </span>
      </div>
    </div>
  );
}
