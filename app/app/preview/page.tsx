"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSpecStore } from "@/lib/store";
import { getTemplate } from "@/lib/templates";
import EmptyState from "@/components/EmptyState";
import type { Meta, EndpointMethod, TemplateTheme } from "@/lib/types";

const ThemeContext = createContext<TemplateTheme | null>(null);
function useTheme(): TemplateTheme {
  const t = useContext(ThemeContext);
  if (!t) throw new Error("useTheme used outside ThemeContext");
  return t;
}
const hash = (h: string) => `#${h}`;

type DownloadPhase = "idle" | "building" | "done" | "error";

export default function PagePreview() {
  const router = useRouter();
  const spec = useSpecStore((s) => s.spec);
  const selectedTemplate = useSpecStore((s) => s.selectedTemplate);

  if (!spec) return <EmptyState />;

  const tpl = getTemplate(selectedTemplate);
  const sheetNames = tpl.sheetList;
  const initialSheet = Math.max(
    0,
    sheetNames.findIndex((s) => s.includes("상세"))
  );

  return (
    <PreviewBody
      sheetNames={sheetNames}
      initialSheet={initialSheet === -1 ? 0 : initialSheet}
      tplName={tpl.name}
      tplCode={tpl.code}
      theme={tpl.theme}
      router={router}
      defaultMeta={{
        project: "결제 서비스 통합 API",
        version: spec.version,
        author: "김도현",
        org: "(주)예시페이먼츠",
        logoName: null,
        logoData: null,
      }}
    />
  );
}

function PreviewBody({
  sheetNames, initialSheet, tplName, tplCode, theme, defaultMeta, router,
}: {
  sheetNames: string[];
  initialSheet: number;
  tplName: string;
  tplCode: string;
  theme: TemplateTheme;
  defaultMeta: Meta;
  router: ReturnType<typeof useRouter>;
}) {
  const spec = useSpecStore((s) => s.spec);
  const selectedTemplate = useSpecStore((s) => s.selectedTemplate);
  const [activeSheet, setActiveSheet] = useState(initialSheet);
  const [meta, setMeta] = useState<Meta>(defaultMeta);
  const [downloadPhase, setDownloadPhase] = useState<DownloadPhase>("idle");
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const logoRef = useRef<HTMLInputElement>(null);

  async function onDownload() {
    if (!spec) return;
    setDownloadPhase("building");
    setDownloadError(null);
    try {
      const { generateXlsx, downloadBlob, safeFileName } = await import("@/lib/excel");
      const blob = await generateXlsx({ templateId: selectedTemplate, spec, meta });
      downloadBlob(blob, safeFileName(meta, meta.version));
      setDownloadPhase("done");
      setTimeout(() => setDownloadPhase("idle"), 3000);
    } catch (e) {
      setDownloadPhase("error");
      setDownloadError(e instanceof Error ? e.message : String(e));
      setTimeout(() => setDownloadPhase("idle"), 4000);
    }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", minHeight: "calc(100vh - 140px)" }}>
      <aside style={{ borderRight: "1px solid var(--border)", background: "var(--surface)", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: 20, borderBottom: "1px solid var(--border)" }}>
          <div className="label-accent" style={{ marginBottom: 14 }}>┌─ STEP 03 / META</div>
          <Field label="프로젝트명" value={meta.project} onChange={(v) => setMeta({ ...meta, project: v })} />
          <Field label="버전" value={meta.version} onChange={(v) => setMeta({ ...meta, version: v })} mono />
          <Field label="작성자" value={meta.author} onChange={(v) => setMeta({ ...meta, author: v })} />
          <Field label="회사명" value={meta.org} onChange={(v) => setMeta({ ...meta, org: v })} />

          <div style={{ marginTop: 14 }}>
            <div className="label" style={{ marginBottom: 6 }}>회사 로고</div>
            <input ref={logoRef} type="file" accept="image/png,image/jpeg,image/gif"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 5 * 1024 * 1024) {
                  alert("로고는 5MB 이하의 PNG/JPG/GIF 파일만 가능합니다.");
                  e.target.value = "";
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => {
                  setMeta({
                    ...meta,
                    logoName: file.name,
                    logoData: typeof reader.result === "string" ? reader.result : null,
                  });
                };
                reader.readAsDataURL(file);
              }} />
            <div style={{ display: "flex", gap: 6, alignItems: "stretch" }}>
              <button className="btn-ghost btn"
                style={{ padding: "6px 10px", fontSize: 12, flex: 1, justifyContent: "flex-start", overflow: "hidden" }}
                onClick={() => logoRef.current?.click()}>
                <span className="mono">[+]</span>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {meta.logoName || "logo.png 업로드"}
                </span>
              </button>
              {meta.logoData && (
                <button className="btn-ghost btn"
                  style={{ padding: "6px 10px", fontSize: 12 }}
                  title="로고 제거"
                  onClick={() => setMeta({ ...meta, logoName: null, logoData: null })}>
                  <span className="mono">[×]</span>
                </button>
              )}
            </div>
            {meta.logoData && (
              <div style={{
                marginTop: 8, padding: 8,
                border: "1px solid var(--border)", background: "var(--bg)",
                display: "flex", alignItems: "center", justifyContent: "center",
                height: 56,
              }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={meta.logoData} alt="로고 미리보기"
                  style={{ maxHeight: 40, maxWidth: "100%", objectFit: "contain" }} />
              </div>
            )}
          </div>
        </div>

        <div style={{ padding: 20, flex: 1 }}>
          <div className="label" style={{ marginBottom: 12 }}>
            SHEETS · <span className="mono" style={{ color: "var(--accent)" }}>{tplCode}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {sheetNames.map((s, i) => (
              <button key={s}
                onClick={() => setActiveSheet(i)}
                style={{
                  textAlign: "left", padding: "8px 10px", display: "flex", gap: 10, alignItems: "center",
                  background: activeSheet === i ? "var(--bg)" : "transparent",
                  borderLeft: `2px solid ${activeSheet === i ? "var(--accent)" : "transparent"}`,
                  color: activeSheet === i ? "var(--text)" : "var(--muted)",
                  fontSize: 13, fontFamily: "var(--font-mono)", marginBottom: 2,
                }}>
                <span style={{ color: "var(--faint)", fontSize: 11 }}>{String(i + 1).padStart(2, "0")}</span>
                <span>{s}</span>
              </button>
            ))}
          </div>
        </div>

        <div style={{ padding: 16, borderTop: "1px solid var(--border)", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--faint)", lineHeight: 1.7 }}>
          <div>output: spec_{meta.version}_{new Date().toISOString().slice(0, 10)}.xlsx</div>
          <div>~ 4.1 MB · {sheetNames.length} sheets · 142 rows</div>
        </div>
      </aside>

      <main style={{ display: "flex", flexDirection: "column" }}>
        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "14px 24px", borderBottom: "1px solid var(--border)", background: "var(--surface)",
        }}>
          <div>
            <div className="mono" style={{ fontSize: 11, color: "var(--faint)", marginBottom: 2 }}>
              {tplName} · {tplCode}
            </div>
            <div style={{ fontSize: 16, fontWeight: 500 }}>
              미리보기 — <span className="mono" style={{ color: "var(--accent)" }}>{sheetNames[activeSheet]}</span>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <button className="btn-ghost btn" onClick={() => router.push("/templates")}>
              <span className="mono">[←]</span> 양식 변경
            </button>
            <button className="btn-ghost btn">
              <span className="mono">[⇣]</span> PDF로
            </button>
            <DownloadButton phase={downloadPhase} onClick={onDownload} />
          </div>
        </div>

        {downloadError && (
          <div style={{
            padding: "8px 24px", borderBottom: "1px solid var(--border)",
            background: "var(--error-bg)", color: "var(--error)",
            fontFamily: "var(--font-mono)", fontSize: 12,
          }}>
            <span style={{ color: "var(--faint)" }}>error:</span> {downloadError}
          </div>
        )}

        <div style={{ flex: 1, background: "#1A2129", padding: 16, overflow: "auto" }}>
          <ExcelCanvas activeSheet={activeSheet} sheetNames={sheetNames} meta={meta} theme={theme} onSelectSheet={setActiveSheet} />
        </div>
      </main>
    </div>
  );
}

function Field({ label, value, onChange, mono }: { label: string; value: string; onChange: (v: string) => void; mono?: boolean }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div className="label" style={{ marginBottom: 5 }}>{label}</div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={mono ? "mono" : ""}
        style={{
          width: "100%", padding: "7px 10px", border: "1px solid var(--border-strong)",
          background: "var(--bg)", color: "var(--text)", fontSize: 13,
        }}
      />
    </div>
  );
}

function DownloadButton({ phase, onClick }: { phase: DownloadPhase; onClick: () => void }) {
  if (phase === "building") {
    return (
      <button className="btn btn-primary" disabled style={{ opacity: 0.7, cursor: "wait" }}>
        <Spinner2 />
        <span>생성 중...</span>
      </button>
    );
  }
  if (phase === "done") {
    return (
      <button className="btn btn-primary">
        <span className="mono">[✓]</span>
        <span>다운로드 완료</span>
      </button>
    );
  }
  if (phase === "error") {
    return (
      <button className="btn" style={{ borderColor: "var(--error)", color: "var(--error)" }} onClick={onClick}>
        <span className="mono">[✕]</span>
        <span>실패 — 다시 시도</span>
      </button>
    );
  }
  return (
    <button className="btn btn-primary btn-lg" onClick={onClick}>
      <span className="mono">[⬇]</span>
      <span>.xlsx 다운로드</span>
    </button>
  );
}

function Spinner2() {
  const frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧"];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % frames.length), 80);
    return () => clearInterval(t);
  }, [frames.length]);
  return <span className="mono">{frames[i]}</span>;
}

/* === Excel Canvas === */
function ExcelCanvas({
  activeSheet, sheetNames, meta, theme, onSelectSheet,
}: {
  activeSheet: number;
  sheetNames: string[];
  meta: Meta;
  theme: TemplateTheme;
  onSelectSheet: (i: number) => void;
}) {
  const sheetName = sheetNames[activeSheet];
  return (
    <ThemeContext.Provider value={theme}>
    <div style={{
      background: hash(theme.cellBg), color: hash(theme.cellColor),
      fontFamily: `'${theme.font}', 'Pretendard', sans-serif`,
      boxShadow: "0 0 0 1px var(--border-strong)",
      width: "100%", minHeight: 700,
      display: "flex", flexDirection: "column",
    }}>
      <div style={{ flex: 1 }}>
        <SheetRenderer name={sheetName} meta={meta} />
      </div>

      <div style={{
        background: "#F3F2F1", borderTop: "1px solid #D0CECC",
        display: "flex", height: 28, alignItems: "center", paddingLeft: 8, gap: 1,
        flexShrink: 0,
      }}>
        {sheetNames.map((s, i) => (
          <button key={s} onClick={() => onSelectSheet(i)} style={{
            background: i === activeSheet ? "#FFFFFF" : "transparent",
            borderTop: `1px solid ${i === activeSheet ? "#D0CECC" : "transparent"}`,
            borderLeft: `1px solid ${i === activeSheet ? "#D0CECC" : "transparent"}`,
            borderRight: `1px solid ${i === activeSheet ? "#D0CECC" : "transparent"}`,
            borderBottom: "none",
            padding: "5px 14px", fontSize: 11,
            fontFamily: "'IBM Plex Sans KR', sans-serif",
            color: i === activeSheet ? "#0F1419" : "#605E5C",
            position: "relative", top: 1, fontWeight: i === activeSheet ? 500 : 400,
            cursor: "pointer",
          }}>
            {s}
          </button>
        ))}
      </div>
    </div>
    </ThemeContext.Provider>
  );
}

function SheetRenderer({ name, meta }: { name: string; meta: Meta }) {
  if (name === "표지" || name === "Overview") return <SheetCover meta={meta} />;
  if (name.includes("이력") || name === "변경이력") return <SheetChangelog title={name} />;
  if (name.includes("목록") || name === "Endpoints" || name === "전문 목록") return <SheetEndpoints title={name} />;
  if (name.includes("상세") || name === "전문 상세" || name === "Details" || name.includes("Details")) return <SheetDetail title={name} />;
  if (name.includes("오류") || name.includes("응답코드") || name.includes("Errors") || name === "코드값 정의") return <SheetErrors title={name} />;
  if (name.includes("용어")) return <SheetTerms title={name} />;
  if (name.includes("데이터") || name === "Schemas") return <SheetSchemas title={name} />;
  if (name.includes("시스템")) return <SheetSystem title={name} />;
  if (name.includes("보안")) return <SheetSecurity title={name} />;
  return <SheetEndpoints title={name} />;
}

/* Excel-like grid primitives */
const ROW_HEIGHT = 24;
const HEADER_HEIGHT = 22;
const ROW_NUM_WIDTH = 38;

interface Cell {
  value: string;
  span?: number;
  bg?: string;
  bold?: boolean;
  size?: number;
  color?: string;
  align?: React.CSSProperties["justifyContent"];
  mono?: boolean;
}

function ColHeaders({ widths }: { widths: number[] }) {
  const theme = useTheme();
  if (!theme.showColumnLetters) return null;
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const rowBorder = hash(theme.headerBorder);
  return (
    <div style={{ display: "flex", position: "sticky", top: 0, zIndex: 2 }}>
      <div style={{
        width: ROW_NUM_WIDTH, height: HEADER_HEIGHT, background: hash(theme.headerFill),
        borderRight: `1px solid ${rowBorder}`, borderBottom: `1px solid ${rowBorder}`,
      }} />
      {widths.map((w, i) => (
        <div key={i} style={{
          width: w, height: HEADER_HEIGHT, background: hash(theme.headerFill),
          borderRight: `1px solid ${rowBorder}`, borderBottom: `1px solid ${rowBorder}`,
          fontFamily: "var(--font-mono)", fontSize: 11, color: "#605E5C",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          {letters[i]}
        </div>
      ))}
    </div>
  );
}

function GridRow({
  rowNum, cells, widths, height, isHeader = false, accent = false,
}: {
  rowNum: number;
  cells: (Cell | null)[];
  widths: number[];
  height?: number;
  isHeader?: boolean;
  accent?: boolean;
}) {
  const theme = useTheme();
  const effectiveHeight = height ?? theme.rowHeight;
  const cellBorder = hash(theme.cellBorder);
  const headerBorder = hash(theme.headerBorder);

  // borderStyle="none" hides everything except the underline beneath header rows
  // (kept so the document still has visible structure when headerStyle=underline).
  const borderRight =
    theme.borderStyle === "none" ? "none" : `1px ${theme.borderStyle} ${cellBorder}`;
  const borderBottomBody =
    theme.borderStyle === "none" ? "none" : `1px ${theme.borderStyle} ${cellBorder}`;
  const borderBottomHeader =
    theme.headerStyle === "underline"
      ? `2px solid ${headerBorder}`
      : `1px ${theme.borderStyle === "none" ? "solid" : theme.borderStyle} ${cellBorder}`;

  // Header rows in "underline" mode have no fill — value sits on white with bold font + bottom rule.
  const headerBg =
    theme.headerStyle === "filled" ? hash(theme.headerFill) : "#FFFFFF";

  return (
    <div style={{ display: "flex" }}>
      {theme.showRowNumbers && (
        <div style={{
          width: ROW_NUM_WIDTH, height: effectiveHeight, background: hash(theme.headerFill),
          borderRight: `1px solid ${headerBorder}`, borderBottom: borderBottomBody,
          fontFamily: "var(--font-mono)", fontSize: 11, color: "#605E5C",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          {rowNum}
        </div>
      )}
      {cells.map((c, i) => {
        if (c === null) return null;
        const span = c.span || 1;
        const w = widths.slice(i, i + span).reduce((a, b) => a + b, 0);
        const bg = c.bg || (isHeader ? headerBg : accent && theme.zebra ? hash(theme.zebraFill) : hash(theme.cellBg));
        return (
          <div key={i} style={{
            width: w, minWidth: w, height: effectiveHeight,
            background: bg,
            borderRight,
            borderBottom: isHeader ? borderBottomHeader : borderBottomBody,
            padding: `0 ${theme.cellPadding}px`, display: "flex", alignItems: "center",
            fontSize: c.size || 12,
            fontWeight: isHeader ? 600 : c.bold ? 600 : 400,
            color: c.color || (isHeader ? hash(theme.headerColor) : hash(theme.cellColor)),
            justifyContent: c.align || "flex-start",
            fontFamily: c.mono ? "var(--font-mono)" : `'${theme.font}', 'Pretendard', sans-serif`,
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }}>
            {c.value}
          </div>
        );
      })}
    </div>
  );
}

const empty = (n: number): Cell[] => Array.from({ length: n }).map(() => ({ value: "" }));

/* === Sheets === */

function SheetCover({ meta }: { meta: Meta }) {
  const theme = useTheme();
  const spec = useSpecStore.getState().spec!;
  const widths = [60, 140, 180, 240, 140, 100];
  const totalWidth = widths.reduce((a, b) => a + b, 0) + (theme.showRowNumbers ? ROW_NUM_WIDTH : 0);
  return (
    <div style={{ overflow: "auto", position: "relative" }}>
      {theme.brandBar && (
        <div style={{
          height: theme.brandBar.height,
          background: hash(theme.brandBar.color),
          width: totalWidth,
        }} />
      )}
      {meta.logoData && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={meta.logoData} alt="회사 로고"
          style={{
            position: "absolute",
            top: (theme.brandBar?.height ?? 0) + 32,
            left: 50,
            maxWidth: 140,
            maxHeight: 50,
            objectFit: "contain",
            zIndex: 5,
          }} />
      )}
      <ColHeaders widths={widths} />
      <GridRow rowNum={1} cells={empty(6)} widths={widths} height={40} />
      <GridRow rowNum={2} cells={[
        { value: meta.project + " API 명세서", span: 6, bold: true, size: 22, align: "center", bg: hash(theme.cellBg) },
        null, null, null, null, null,
      ]} widths={widths} height={56} />
      <GridRow rowNum={3} cells={empty(6)} widths={widths} />
      <GridRow rowNum={4} cells={[
        { value: "" },
        { value: "문서번호", bg: hash(theme.headerFill), bold: true, align: "center" },
        { value: "API-SPEC-" + meta.version, mono: true, span: 2 }, null,
        { value: "", span: 2 }, null,
      ]} widths={widths} />
      <GridRow rowNum={5} cells={[
        { value: "" },
        { value: "프로젝트명", bg: hash(theme.headerFill), bold: true, align: "center" },
        { value: meta.project, span: 2 }, null,
        { value: "", span: 2 }, null,
      ]} widths={widths} />
      <GridRow rowNum={6} cells={[
        { value: "" },
        { value: "버전", bg: hash(theme.headerFill), bold: true, align: "center" },
        { value: meta.version, mono: true },
        { value: "작성일자", bg: hash(theme.headerFill), bold: true, align: "center" },
        { value: "2026-05-02", mono: true, span: 2 }, null,
      ]} widths={widths} />
      <GridRow rowNum={7} cells={[
        { value: "" },
        { value: "작성자", bg: hash(theme.headerFill), bold: true, align: "center" },
        { value: meta.author },
        { value: "소속", bg: hash(theme.headerFill), bold: true, align: "center" },
        { value: meta.org, span: 2 }, null,
      ]} widths={widths} />
      <GridRow rowNum={8} cells={[
        { value: "" },
        { value: "발주기관", bg: hash(theme.headerFill), bold: true, align: "center" },
        { value: "—", span: 2, color: "#888" }, null,
        { value: "", span: 2 }, null,
      ]} widths={widths} />
      <GridRow rowNum={9} cells={empty(6)} widths={widths} />
      {Array.from({ length: 5 }).map((_, i) => (
        <GridRow key={i} rowNum={10 + i} cells={empty(6)} widths={widths} />
      ))}
      {/* footer note row — matches the buildCover output */}
      <GridRow rowNum={15} cells={[
        { value: "" },
        {
          value: `생성: spec·xlsx · ${spec.fileName} · ${spec.parsedAt}`,
          span: 5,
          color: "#888",
          size: 9,
          align: "flex-end",
        },
        null, null, null, null,
      ]} widths={widths} />
      {Array.from({ length: 4 }).map((_, i) => (
        <GridRow key={`pad-${i}`} rowNum={16 + i} cells={empty(6)} widths={widths} />
      ))}
    </div>
  );
}

function SheetChangelog({ title }: { title: string }) {
  const theme = useTheme();
  const widths = [80, 120, 130, 110, 480];
  const spec = useSpecStore.getState().spec!;
  return (
    <div style={{ overflow: "auto" }}>
      <ColHeaders widths={widths} />
      <GridRow rowNum={1} cells={[{ value: title, span: 5, bold: true, size: 16, align: "flex-start" }, null, null, null, null]} widths={widths} height={40} />
      <GridRow rowNum={2} cells={[
        { value: "No.", align: "center" },
        { value: "버전", align: "center" },
        { value: "개정일자", align: "center" },
        { value: "작성자", align: "center" },
        { value: "주요 변경 사항", align: "center" },
      ]} widths={widths} isHeader />
      {spec.changelog.length > 0 ? (
        spec.changelog.map((c, i) => (
          <GridRow key={i} rowNum={3 + i} cells={[
            { value: String(i + 1), align: "center", mono: true },
            { value: c.ver, mono: true, align: "center" },
            { value: c.date, mono: true, align: "center" },
            { value: c.author, align: "center" },
            { value: c.desc },
          ]} widths={widths} accent={i % 2 === 1} />
        ))
      ) : (
        <GridRow rowNum={3} cells={[
          { value: "—", align: "center", mono: true, color: "#888" },
          { value: "(개정이력 없음 — OpenAPI에 x-changelog 확장을 추가하면 자동으로 채워집니다)", span: 4, color: "#888" },
          null, null, null,
        ]} widths={widths} />
      )}
      {Array.from({ length: Math.max(0, 12 - spec.changelog.length) }).map((_, i) => (
        <GridRow key={i} rowNum={3 + (spec.changelog.length || 1) + i}
          cells={[{ value: "" }, { value: "" }, { value: "" }, { value: "" }, { value: "" }]}
          widths={widths} />
      ))}
    </div>
  );
}

function SheetEndpoints({ title }: { title: string }) {
  const theme = useTheme();
  const widths = [50, 80, 280, 220, 100, 100, 90];
  const spec = useSpecStore.getState().spec!;
  return (
    <div style={{ overflow: "auto" }}>
      <ColHeaders widths={widths} />
      <GridRow rowNum={1} cells={[{ value: title, span: 7, bold: true, size: 16 }, null, null, null, null, null, null]} widths={widths} height={40} />
      <GridRow rowNum={2} cells={[
        { value: "No.", align: "center" },
        { value: "Method", align: "center" },
        { value: "URI", align: "center" },
        { value: "기능명", align: "center" },
        { value: "구분", align: "center" },
        { value: "인증", align: "center" },
        { value: "담당자", align: "center" },
      ]} widths={widths} isHeader />
      {spec.endpointList.map((e, i) => (
        <GridRow key={i} rowNum={3 + i} cells={[
          { value: String(i + 1).padStart(3, "0"), align: "center", mono: true },
          { value: e.method, mono: true, align: "center", bold: true, color: methodHexColor(e.method) },
          { value: e.path, mono: true },
          { value: e.summary },
          { value: e.tag, align: "center" },
          { value: "Bearer", align: "center", mono: true, size: 11 },
          { value: "김도현", align: "center" },
        ]} widths={widths} accent={i % 2 === 1} />
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <GridRow key={i} rowNum={3 + spec.endpointList.length + i}
          cells={Array.from({ length: 7 }).map(() => ({ value: "" }))} widths={widths} />
      ))}
    </div>
  );
}

function methodHexColor(m: EndpointMethod) {
  return ({
    GET: "#2D7A4F",
    POST: "#1E5A8C",
    PUT: "#A56B1D",
    DELETE: "#A53636",
    PATCH: "#7A3D8C",
  } as Record<EndpointMethod, string>)[m] || "#1F2730";
}

function SheetDetail({ title: _title }: { title: string }) {
  const theme = useTheme();
  const widths = [90, 130, 110, 130, 240, 180];
  const spec = useSpecStore.getState().spec!;
  const details = spec.details;

  let row = 1;
  const out: React.ReactElement[] = [];

  out.push(<ColHeaders key="hdr" widths={widths} />);

  if (details.length === 0) {
    out.push(
      <GridRow key="empty" rowNum={row++}
        cells={[
          { value: "—", align: "center", mono: true, color: "#888" },
          { value: "(파싱된 endpoint가 없습니다 — paths 정의를 확인하세요)", span: 5, color: "#888" },
          null, null, null, null,
        ]}
        widths={widths} />
    );
    return <div style={{ overflow: "auto" }}>{out}</div>;
  }

  details.forEach((d, idx) => {
    // separator before each (except first) — wider with darker fill for visual break
    if (idx > 0) {
      out.push(
        <GridRow key={`sep-${idx}`} rowNum={row++}
          cells={[{ value: "", span: 6, bg: hash(theme.zebraFill) }, null, null, null, null, null]}
          widths={widths} height={28} />
      );
    }

    // Group header — strong colored band that announces a new endpoint
    out.push(
      <GridRow key={`gh-${idx}`} rowNum={row++} cells={[
        { value: d.method, mono: true, bold: true, align: "center", color: "#FFFFFF", bg: methodHexColor(d.method), size: 12 },
        {
          value: `[${d.id}]  ${d.path}    ·  ${d.tag}`,
          span: 5,
          bold: true,
          size: 13,
          color: hash(theme.groupHeaderFg),
          bg: hash(theme.groupHeaderBg),
        },
        null, null, null, null,
      ]} widths={widths} height={32} />
    );

    // Meta block (starts at column A)
    out.push(
      <GridRow key={`m1-${idx}`} rowNum={row++} cells={[
        { value: "API ID", bg: hash(theme.headerFill), bold: true, align: "center" },
        { value: d.id, mono: true },
        { value: "Method", bg: hash(theme.headerFill), bold: true, align: "center" },
        { value: d.method, mono: true, bold: true, color: methodHexColor(d.method) },
        { value: d.tag, mono: true, color: "#605E5C", size: 11, span: 2 },
        null,
      ]} widths={widths} />
    );
    out.push(
      <GridRow key={`m2-${idx}`} rowNum={row++} cells={[
        { value: "URI", bg: hash(theme.headerFill), bold: true, align: "center" },
        { value: d.path, mono: true, span: 5 },
        null, null, null, null,
      ]} widths={widths} />
    );
    out.push(
      <GridRow key={`m3-${idx}`} rowNum={row++} cells={[
        { value: "기능명", bg: hash(theme.headerFill), bold: true, align: "center" },
        { value: d.summary, span: 5 },
        null, null, null, null,
      ]} widths={widths} />
    );
    out.push(
      <GridRow key={`m4-${idx}`} rowNum={row++} cells={[
        { value: "설명", bg: hash(theme.headerFill), bold: true, align: "center" },
        { value: d.description || "—", span: 5, color: d.description ? "#1F2730" : "#888" },
        null, null, null, null,
      ]} widths={widths} />
    );

    // Request section
    out.push(
      <GridRow key={`rh-${idx}`} rowNum={row++}
        cells={[{ value: "■ 요청 (Request)", span: 6, bold: true, size: 13, color: "#1F2730" }, null, null, null, null, null]}
        widths={widths} />
    );
    out.push(
      <GridRow key={`rhdr-${idx}`} rowNum={row++} cells={[
        { value: "No.", align: "center" },
        { value: "항목명", align: "center" },
        { value: "타입", align: "center" },
        { value: "필수", align: "center" },
        { value: "설명", align: "center" },
        { value: "예시", align: "center" },
      ]} widths={widths} isHeader />
    );
    if (d.request.length > 0) {
      d.request.forEach((r, i) => {
        out.push(
          <GridRow key={`r-${idx}-${i}`} rowNum={row++} cells={[
            { value: String(i + 1), align: "center", mono: true },
            { value: r.name, mono: true },
            { value: r.type, mono: true, color: "#1E5A8C" },
            { value: r.required, align: "center", bold: true, color: r.required === "Y" ? "#A53636" : "#888" },
            { value: r.desc },
            { value: r.example, mono: true, color: "#605E5C", size: 11 },
          ]} widths={widths} accent={i % 2 === 1} />
        );
      });
    } else {
      out.push(
        <GridRow key={`re-${idx}`} rowNum={row++} cells={[
          { value: "—", align: "center", mono: true, color: "#888" },
          { value: "(요청 파라미터 정의 없음)", span: 5, color: "#888" },
          null, null, null, null,
        ]} widths={widths} />
      );
    }

    // Response section
    out.push(
      <GridRow key={`ph-${idx}`} rowNum={row++}
        cells={[{ value: "■ 응답 (Response)", span: 6, bold: true, size: 13 }, null, null, null, null, null]}
        widths={widths} />
    );
    out.push(
      <GridRow key={`phdr-${idx}`} rowNum={row++} cells={[
        { value: "No.", align: "center" },
        { value: "항목명", align: "center" },
        { value: "타입", align: "center" },
        { value: "필수", align: "center" },
        { value: "설명", align: "center" },
        { value: "예시", align: "center" },
      ]} widths={widths} isHeader />
    );
    if (d.response.length > 0) {
      d.response.forEach((r, i) => {
        out.push(
          <GridRow key={`p-${idx}-${i}`} rowNum={row++} cells={[
            { value: String(i + 1), align: "center", mono: true },
            { value: r.name, mono: true },
            { value: r.type, mono: true, color: "#1E5A8C" },
            { value: r.required, align: "center", bold: true, color: r.required === "Y" ? "#A53636" : "#888" },
            { value: r.desc },
            { value: r.example, mono: true, color: "#605E5C", size: 11 },
          ]} widths={widths} accent={i % 2 === 1} />
        );
      });
    } else {
      out.push(
        <GridRow key={`pe-${idx}`} rowNum={row++} cells={[
          { value: "—", align: "center", mono: true, color: "#888" },
          { value: "(2xx 응답에 application/json 스키마가 정의되지 않았습니다)", span: 5, color: "#888" },
          null, null, null, null,
        ]} widths={widths} />
      );
    }

    // Error section (per endpoint)
    out.push(
      <GridRow key={`eh-${idx}`} rowNum={row++}
        cells={[{ value: "■ 오류 (Errors)", span: 6, bold: true, size: 13 }, null, null, null, null, null]}
        widths={widths} />
    );
    out.push(
      <GridRow key={`ehdr-${idx}`} rowNum={row++} cells={[
        { value: "No.", align: "center" },
        { value: "오류 코드", align: "center" },
        { value: "HTTP", align: "center" },
        { value: "설명", align: "center", span: 3 },
        null, null,
      ]} widths={widths} isHeader />
    );
    if (d.errors.length > 0) {
      d.errors.forEach((e, i) => {
        out.push(
          <GridRow key={`e-${idx}-${i}`} rowNum={row++} cells={[
            { value: String(i + 1), align: "center", mono: true },
            { value: e.code, mono: true, color: "#A53636", bold: true },
            { value: e.http, align: "center", mono: true },
            { value: e.desc, span: 3 }, null, null,
          ]} widths={widths} accent={i % 2 === 1} />
        );
      });
    } else {
      out.push(
        <GridRow key={`ee-${idx}`} rowNum={row++} cells={[
          { value: "—", align: "center", mono: true, color: "#888" },
          { value: "(4xx/5xx 응답 정의 없음)", span: 5, color: "#888" },
          null, null, null, null,
        ]} widths={widths} />
      );
    }
  });

  return <div style={{ overflow: "auto" }}>{out}</div>;
}

function SheetErrors({ title }: { title: string }) {
  const theme = useTheme();
  const widths = [60, 220, 100, 380, 120];
  const spec = useSpecStore.getState().spec!;
  const errors = spec.commonErrors;
  return (
    <div style={{ overflow: "auto" }}>
      <ColHeaders widths={widths} />
      <GridRow rowNum={1} cells={[{ value: title, span: 5, bold: true, size: 16 }, null, null, null, null]} widths={widths} height={40} />
      <GridRow rowNum={2} cells={[
        { value: "No.", align: "center" },
        { value: "오류 코드", align: "center" },
        { value: "HTTP Status", align: "center" },
        { value: "설명", align: "center" },
        { value: "대응 조치", align: "center" },
      ]} widths={widths} isHeader />
      {errors.length > 0 ? (
        errors.map((e, i) => (
          <GridRow key={i} rowNum={3 + i} cells={[
            { value: String(i + 1), align: "center", mono: true },
            { value: e.code, mono: true, color: "#A53636", bold: true },
            { value: e.http, align: "center", mono: true },
            { value: e.desc },
            { value: "재시도 후 문의", color: "#605E5C" },
          ]} widths={widths} accent={i % 2 === 1} />
        ))
      ) : (
        <GridRow rowNum={3} cells={[
          { value: "—", align: "center", mono: true, color: "#888" },
          { value: "(전체 API에 정의된 4xx/5xx 응답이 없습니다)", span: 4, color: "#888" },
          null, null, null,
        ]} widths={widths} />
      )}
      {Array.from({ length: Math.max(0, 14 - errors.length) }).map((_, i) => (
        <GridRow key={i} rowNum={3 + (errors.length || 1) + i}
          cells={Array.from({ length: 5 }).map(() => ({ value: "" }))} widths={widths} />
      ))}
    </div>
  );
}

function SheetTerms({ title }: { title: string }) {
  const theme = useTheme();
  const widths = [50, 180, 200, 380];
  const spec = useSpecStore.getState().spec!;
  const terms = spec.tagsList;
  return (
    <div style={{ overflow: "auto" }}>
      <ColHeaders widths={widths} />
      <GridRow rowNum={1} cells={[{ value: title, span: 4, bold: true, size: 16 }, null, null, null]} widths={widths} height={40} />
      <GridRow rowNum={2} cells={[
        { value: "No.", align: "center" },
        { value: "용어 (한)", align: "center" },
        { value: "용어 (영)", align: "center" },
        { value: "정의", align: "center" },
      ]} widths={widths} isHeader />
      {terms.length > 0 ? (
        terms.map((t, i) => (
          <GridRow key={i} rowNum={3 + i} cells={[
            { value: String(i + 1), align: "center", mono: true },
            { value: t.name, bold: true },
            { value: t.name, mono: true },
            { value: t.description || "(설명 없음)", color: t.description ? "#1F2730" : "#888" },
          ]} widths={widths} accent={i % 2 === 1} />
        ))
      ) : (
        <GridRow rowNum={3} cells={[
          { value: "—", align: "center", mono: true, color: "#888" },
          { value: "(태그 정의 없음 — OpenAPI tags 또는 x-terms 확장을 추가하세요)", span: 3, color: "#888" },
          null, null,
        ]} widths={widths} />
      )}
      {Array.from({ length: Math.max(0, 10 - terms.length) }).map((_, i) => (
        <GridRow key={i} rowNum={3 + (terms.length || 1) + i}
          cells={Array.from({ length: 4 }).map(() => ({ value: "" }))} widths={widths} />
      ))}
    </div>
  );
}

function SheetSchemas({ title }: { title: string }) {
  const theme = useTheme();
  const widths = [50, 180, 130, 90, 350];
  const spec = useSpecStore.getState().spec!;
  const rows = spec.schemasList;
  return (
    <div style={{ overflow: "auto" }}>
      <ColHeaders widths={widths} />
      <GridRow rowNum={1} cells={[{ value: title, span: 5, bold: true, size: 16 }, null, null, null, null]} widths={widths} height={40} />
      <GridRow rowNum={2} cells={[
        { value: "No.", align: "center" },
        { value: "스키마명", align: "center" },
        { value: "타입", align: "center" },
        { value: "필수", align: "center" },
        { value: "설명", align: "center" },
      ]} widths={widths} isHeader />
      {rows.length > 0 ? (
        rows.map((r, i) => (
          <GridRow key={i} rowNum={3 + i} cells={[
            { value: String(i + 1), align: "center", mono: true },
            { value: r.name, mono: true },
            { value: r.type, mono: true, color: "#1E5A8C" },
            { value: r.required, align: "center", bold: true, color: r.required === "Y" ? "#A53636" : "#888" },
            { value: r.desc || "(설명 없음)", color: r.desc ? "#1F2730" : "#888" },
          ]} widths={widths} accent={i % 2 === 1} />
        ))
      ) : (
        <GridRow rowNum={3} cells={[
          { value: "—", align: "center", mono: true, color: "#888" },
          { value: "(components/schemas (3.x) 또는 definitions (2.0) 정의 없음)", span: 4, color: "#888" },
          null, null, null,
        ]} widths={widths} />
      )}
      {Array.from({ length: Math.max(0, 10 - rows.length) }).map((_, i) => (
        <GridRow key={i} rowNum={3 + (rows.length || 1) + i}
          cells={Array.from({ length: 5 }).map(() => ({ value: "" }))} widths={widths} />
      ))}
    </div>
  );
}

function SheetSystem({ title }: { title: string }) {
  const theme = useTheme();
  const widths = [60, 160, 200, 380];
  const spec = useSpecStore.getState().spec!;
  const servers = spec.servers;
  return (
    <div style={{ overflow: "auto" }}>
      <ColHeaders widths={widths} />
      <GridRow rowNum={1} cells={[{ value: title, span: 4, bold: true, size: 16 }, null, null, null]} widths={widths} height={40} />
      <GridRow rowNum={2} cells={[
        { value: "No.", align: "center" },
        { value: "구성 요소", align: "center" },
        { value: "엔드포인트", align: "center" },
        { value: "설명", align: "center" },
      ]} widths={widths} isHeader />
      {servers.length > 0 ? (
        servers.map((url, i) => (
          <GridRow key={i} rowNum={3 + i} cells={[
            { value: String(i + 1), align: "center", mono: true },
            { value: `Server ${i + 1}` },
            { value: url, mono: true, size: 11 },
            { value: i === 0 ? "기본 서비스 엔드포인트" : "보조 / 환경별 엔드포인트" },
          ]} widths={widths} accent={i % 2 === 1} />
        ))
      ) : (
        <GridRow rowNum={3} cells={[
          { value: "—", align: "center", mono: true, color: "#888" },
          { value: "(servers 정의 없음 — OpenAPI 3.x의 servers 또는 2.0의 host/basePath를 추가하세요)", span: 3, color: "#888" },
          null, null,
        ]} widths={widths} />
      )}
      {Array.from({ length: Math.max(0, 16 - servers.length) }).map((_, i) => (
        <GridRow key={i} rowNum={3 + (servers.length || 1) + i}
          cells={Array.from({ length: 4 }).map(() => ({ value: "" }))} widths={widths} />
      ))}
    </div>
  );
}

function SheetSecurity({ title }: { title: string }) {
  const theme = useTheme();
  const widths = [60, 180, 160, 400];
  return (
    <div style={{ overflow: "auto" }}>
      <ColHeaders widths={widths} />
      <GridRow rowNum={1} cells={[{ value: title, span: 4, bold: true, size: 16 }, null, null, null]} widths={widths} height={40} />
      <GridRow rowNum={2} cells={[
        { value: "No.", align: "center" },
        { value: "항목", align: "center" },
        { value: "구분", align: "center" },
        { value: "내용", align: "center" },
      ]} widths={widths} isHeader />
      <GridRow rowNum={3} cells={[
        { value: "—", align: "center", mono: true, color: "#888" },
        { value: "(보안 요건 자동 추출 미지원 — 곧 components/securitySchemes 기준 추출 예정)", span: 3, color: "#888" },
        null, null,
      ]} widths={widths} />
      {Array.from({ length: 16 }).map((_, i) => (
        <GridRow key={i} rowNum={4 + i}
          cells={Array.from({ length: 4 }).map(() => ({ value: "" }))} widths={widths} />
      ))}
    </div>
  );
}
