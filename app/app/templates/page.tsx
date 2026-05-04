"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSpecStore } from "@/lib/store";
import { TEMPLATES } from "@/lib/templates";
import EmptyState from "@/components/EmptyState";
import type { Template, LabelKind, EndpointMethod } from "@/lib/types";

export default function PageTemplates() {
  const router = useRouter();
  const spec = useSpecStore((s) => s.spec);
  const selectedTemplate = useSpecStore((s) => s.selectedTemplate);
  const setSelectedTemplate = useSpecStore((s) => s.setSelectedTemplate);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [selected, setSelected] = useState(selectedTemplate || "standard");

  if (!spec) return <EmptyState />;

  function onNext() {
    setSelectedTemplate(selected);
    router.push("/preview");
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", minHeight: "calc(100vh - 140px)" }}>
      <aside style={{ borderRight: "1px solid var(--border)", background: "var(--surface)", padding: 24 }}>
        <div className="label-accent" style={{ marginBottom: 18 }}>┌─ PARSED SPEC</div>

        <div style={{ marginBottom: 6, fontSize: 11, color: "var(--faint)", fontFamily: "var(--font-mono)" }}>TITLE</div>
        <div style={{ fontSize: 18, fontWeight: 500, marginBottom: 4 }}>{spec.title}</div>
        <div className="mono" style={{ color: "var(--muted)", fontSize: 12, marginBottom: 24 }}>{spec.titleEn}</div>

        <div className="divider" style={{ marginBottom: 16 }} />

        <MetaRow k="VERSION" v={spec.version} mono />
        <MetaRow k="ENDPOINTS" v={spec.endpoints} mono />
        <MetaRow k="TAGS" v={spec.tags} mono />
        <MetaRow k="SCHEMAS" v={spec.schemas} mono />

        <div style={{ marginTop: 20, marginBottom: 16 }} className="divider" />

        <div className="label" style={{ marginBottom: 10 }}>SOURCE</div>
        <div className="mono" style={{ fontSize: 11, color: "var(--muted)", wordBreak: "break-all", lineHeight: 1.6 }}>
          <div>{spec.fileName}</div>
          <div style={{ color: "var(--faint)" }}>{spec.fileSize} · parsed {spec.parsedAt}</div>
        </div>

        <div style={{ marginTop: 20 }} className="divider" />

        <div style={{ marginTop: 16 }}>
          <div className="label" style={{ marginBottom: 10 }}>ENDPOINT PREVIEW</div>
          <div style={{
            border: "1px solid var(--border)", background: "var(--bg)", padding: "8px 0",
            fontFamily: "var(--font-mono)", fontSize: 11, maxHeight: 240, overflow: "auto",
          }}>
            {spec.endpointList.slice(0, 10).map((e, i) => (
              <div key={i} style={{ display: "flex", gap: 8, padding: "3px 12px" }}>
                <span style={{ color: methodColor(e.method), width: 50, fontWeight: 500 }}>{e.method}</span>
                <span style={{ color: "var(--text)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {e.path}
                </span>
              </div>
            ))}
            <div style={{ padding: "6px 12px", color: "var(--faint)", fontSize: 10 }}>
              ... +{spec.endpoints - 10} more
            </div>
          </div>
        </div>
      </aside>

      <main style={{ padding: "32px 40px", display: "flex", flexDirection: "column" }}>
        <div className="label-accent" style={{ marginBottom: 12 }}>┌─ STEP 02 / SELECT TEMPLATE</div>
        <h2 style={{ fontSize: 24, fontWeight: 500, marginBottom: 8, letterSpacing: "-0.01em" }}>출력 양식 선택</h2>
        <p style={{ color: "var(--muted)", marginBottom: 32, fontSize: 14 }}>
          한국 SI 환경에서 자주 쓰이는 산출물 양식입니다. 각 카드를 호버하면 시트 구성을 미리 볼 수 있습니다.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, flex: 1, alignContent: "start" }}>
          {TEMPLATES.map((t) => (
            <TemplateCard key={t.id}
              t={t}
              hovered={hoverId === t.id}
              selected={selected === t.id}
              onHover={() => setHoverId(t.id)}
              onLeave={() => setHoverId(null)}
              onClick={() => setSelected(t.id)}
            />
          ))}
        </div>

        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          marginTop: 32, paddingTop: 20, borderTop: "1px solid var(--border)",
        }}>
          <div className="mono" style={{ color: "var(--muted)", fontSize: 12 }}>
            <span style={{ color: "var(--faint)" }}>selected →</span>{" "}
            <span style={{ color: "var(--accent)" }}>
              {TEMPLATES.find((x) => x.id === selected)?.name}
            </span>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn-ghost btn" onClick={() => router.push("/")}>
              <span className="mono">[←]</span><span>이전</span>
            </button>
            <button className="btn btn-primary" onClick={onNext}>
              <span>다음</span><span className="mono">→</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

function methodColor(m: EndpointMethod) {
  return ({
    GET: "var(--accent)",
    POST: "#7DABD3",
    PUT: "#E5B567",
    DELETE: "#E07B7B",
    PATCH: "#C58FD3",
  } as Record<EndpointMethod, string>)[m] || "var(--muted)";
}

function MetaRow({ k, v, mono }: { k: string; v: string | number; mono?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13 }}>
      <span className="mono" style={{ color: "var(--faint)", fontSize: 11 }}>{k}</span>
      <span className={mono ? "mono" : ""} style={{ color: "var(--text)" }}>{v}</span>
    </div>
  );
}

function TemplateCard({
  t, hovered, selected, onHover, onLeave, onClick,
}: {
  t: Template;
  hovered: boolean;
  selected: boolean;
  onHover: () => void;
  onLeave: () => void;
  onClick: () => void;
}) {
  return (
    <div
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      onClick={onClick}
      style={{
        border: `1px solid ${selected ? "var(--accent)" : hovered ? "var(--border-strong)" : "var(--border)"}`,
        background: selected ? "var(--accent-bg)" : "var(--surface)",
        padding: 16, cursor: "pointer", position: "relative", transition: "all 0.12s ease",
      }}
    >
      {selected && (
        <div style={{
          position: "absolute", top: 0, right: 0, background: "var(--accent)", color: "var(--bg)",
          fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 500, padding: "2px 8px", letterSpacing: "0.06em",
        }}>
          ✓ SELECTED
        </div>
      )}

      <MiniSheet hovered={hovered} sheetList={t.sheetList} />

      <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <LabelChip kind={t.labelKind} text={t.label} />
        <span className="mono" style={{ color: "var(--faint)", fontSize: 10 }}>{t.code}</span>
      </div>

      <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 4 }}>{t.name}</div>
      <div style={{ color: "var(--muted)", fontSize: 12, marginBottom: 10 }}>{t.desc}</div>

      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        paddingTop: 10, borderTop: "1px dashed var(--border)",
        fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--muted)",
      }}>
        <span>{t.sheets} sheets</span>
        <span style={{ color: hovered ? "var(--accent)" : "var(--faint)" }}>
          {hovered ? "▸ hover preview" : "▸ click to select"}
        </span>
      </div>
    </div>
  );
}

function LabelChip({ kind, text }: { kind: LabelKind; text: string }) {
  const colors = ({
    primary: { bg: "var(--accent-bg)", fg: "var(--accent)", bd: "var(--accent-dim)" },
    warn: { bg: "rgba(229, 181, 103, 0.08)", fg: "var(--warn)", bd: "rgba(229, 181, 103, 0.4)" },
    muted: { bg: "var(--surface-2)", fg: "var(--muted)", bd: "var(--border)" },
  } as Record<LabelKind, { bg: string; fg: string; bd: string }>)[kind || "muted"];
  return (
    <span style={{
      fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.04em", padding: "2px 7px",
      background: colors.bg, color: colors.fg, border: `1px solid ${colors.bd}`,
    }}>
      {text}
    </span>
  );
}

function MiniSheet({ hovered, sheetList }: { hovered: boolean; sheetList: string[] }) {
  return (
    <div style={{ height: 130, background: "var(--bg)", border: "1px solid var(--border)", position: "relative", overflow: "hidden" }}>
      {!hovered && <ThumbnailGrid />}
      {hovered && <SheetListPreview sheets={sheetList} />}
    </div>
  );
}

function ThumbnailGrid() {
  const cols = 6;
  const rows = 7;
  return (
    <div style={{ padding: 6 }}>
      <div style={{ display: "flex", height: 10 }}>
        <div style={{ width: 14 }} />
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} style={{
            flex: 1, background: "var(--surface-3)",
            borderRight: "1px solid var(--border)", borderBottom: "1px solid var(--border)",
          }} />
        ))}
      </div>
      <div style={{
        height: 14, background: "var(--surface-2)", borderBottom: "1px solid var(--border-strong)",
        display: "flex", alignItems: "center", paddingLeft: 18,
      }}>
        <div style={{ width: 60, height: 4, background: "var(--accent)", opacity: 0.6 }} />
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} style={{ display: "flex", height: 9 }}>
          <div style={{
            width: 14, background: "var(--surface-2)",
            borderRight: "1px solid var(--border)", borderBottom: "1px solid var(--border)",
          }} />
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} style={{
              flex: 1, borderRight: "1px solid var(--border)", borderBottom: "1px solid var(--border)", padding: "1.5px 2px",
            }}>
              {(r + c) % 3 !== 0 && (
                <div style={{
                  height: 2, width: `${40 + ((r * 7 + c * 13) % 40)}%`,
                  background: r === 0 ? "var(--text)" : "var(--muted)",
                  opacity: r === 0 ? 0.5 : 0.3,
                }} />
              )}
            </div>
          ))}
        </div>
      ))}
      <div style={{
        position: "absolute", bottom: 0, left: 0, right: 0, height: 12, background: "var(--surface-2)",
        borderTop: "1px solid var(--border)", display: "flex", gap: 1, padding: "0 4px", alignItems: "flex-end",
      }}>
        <div style={{ background: "var(--bg)", padding: "0 8px", height: 10, fontSize: 7, color: "var(--accent)", fontFamily: "var(--font-mono)", display: "flex", alignItems: "center" }}>표지</div>
        <div style={{ padding: "0 8px", height: 10, fontSize: 7, color: "var(--faint)", fontFamily: "var(--font-mono)", display: "flex", alignItems: "center" }}>API목록</div>
        <div style={{ padding: "0 8px", height: 10, fontSize: 7, color: "var(--faint)", fontFamily: "var(--font-mono)", display: "flex", alignItems: "center" }}>···</div>
      </div>
    </div>
  );
}

function SheetListPreview({ sheets }: { sheets: string[] }) {
  return (
    <div style={{ padding: 12, fontFamily: "var(--font-mono)" }}>
      <div style={{ fontSize: 9, color: "var(--accent)", letterSpacing: "0.1em", marginBottom: 8 }}>
        SHEETS / {sheets.length}
      </div>
      {sheets.map((s, i) => (
        <div key={i} style={{ display: "flex", gap: 8, fontSize: 11, padding: "2px 0", color: "var(--text)" }}>
          <span style={{ color: "var(--faint)" }}>{String(i + 1).padStart(2, "0")}</span>
          <span>{s}</span>
        </div>
      ))}
    </div>
  );
}
