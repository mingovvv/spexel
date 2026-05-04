"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSpecStore } from "@/lib/store";
import { parseOpenAPISource, ParseError } from "@/lib/parse";
import { PETSTORE_YAML } from "@/lib/sample-petstore";

type Phase = "idle" | "parsing" | "error";

export default function PageLanding() {
  const router = useRouter();
  const setSpec = useSpecStore((s) => s.setSpec);
  const [dragOver, setDragOver] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [showUrl, setShowUrl] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function runParse(args: { text: string; fileName: string; fileSize?: number }) {
    setFileName(args.fileName);
    setPhase("parsing");
    setErrorMsg(null);
    // Yield to next paint so the parsing UI shows briefly even on tiny specs.
    await new Promise((r) => setTimeout(r, 350));
    try {
      const spec = await parseOpenAPISource(args);
      setSpec(spec);
      router.push("/templates");
    } catch (e) {
      setPhase("error");
      const msg =
        e instanceof ParseError
          ? e.message
          : e instanceof Error
            ? e.message
            : "알 수 없는 오류가 발생했습니다.";
      setErrorMsg(msg);
    }
  }

  function onFiles(files: FileList | null) {
    if (!files || !files.length) return;
    const f = files[0];
    const ok = /\.(json|ya?ml)$/i.test(f.name);
    if (!ok) {
      setFileName(f.name);
      setPhase("error");
      setErrorMsg(`'${f.name}' — 지원하지 않는 확장자입니다. .json / .yaml / .yml 만 가능합니다.`);
      return;
    }
    f.text()
      .then((text) => runParse({ text, fileName: f.name, fileSize: f.size }))
      .catch((e) => {
        setPhase("error");
        setErrorMsg(`파일을 읽지 못했습니다: ${e instanceof Error ? e.message : String(e)}`);
      });
  }

  function loadSample() {
    void runParse({
      text: PETSTORE_YAML,
      fileName: "sample-openapi.yaml",
      fileSize: PETSTORE_YAML.length,
    });
  }

  function loadUrl() {
    const url = urlInput.trim();
    if (!url) return;
    const fullUrl = url.startsWith("http") ? url : `https://${url}`;
    const fname = url.split("/").pop() || "remote-spec";
    setFileName(fname);
    setPhase("parsing");
    setErrorMsg(null);
    fetch(fullUrl)
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const text = await r.text();
        return runParse({ text, fileName: fname, fileSize: text.length });
      })
      .catch((e) => {
        setPhase("error");
        const m = e instanceof Error ? e.message : String(e);
        setErrorMsg(
          m.includes("Failed to fetch") || m.includes("CORS")
            ? `URL을 가져오지 못했습니다 (CORS 차단 가능). 파일을 다운로드해서 직접 업로드해보세요.`
            : `URL 가져오기 실패: ${m}`
        );
      });
  }

  return (
    <div style={{ maxWidth: 1080, margin: "0 auto", padding: "64px 32px 32px" }}>
      <div style={{ marginBottom: 56 }}>
        <div className="label-accent" style={{ marginBottom: 14 }}>
          ┌─ STEP 01 / UPLOAD SPEC
        </div>
        <h1 style={{ fontSize: 42, fontWeight: 500, letterSpacing: "-0.02em", lineHeight: 1.2, marginBottom: 16, color: "var(--text)" }}>
          OpenAPI 스펙을<br />
          <span style={{ color: "var(--muted)" }}>한국 SI 표준 </span>
          <span className="mono" style={{ color: "var(--accent)", fontWeight: 500, fontSize: 38 }}>.xlsx</span>
          <span style={{ color: "var(--muted)" }}> 명세서로</span>
        </h1>
        <p style={{ fontSize: 16, color: "var(--muted)", maxWidth: 640, lineHeight: 1.6 }}>
          공공기관·금융권·대기업 SI 산출물 양식에 맞춰 변환합니다. 서버 업로드 없이 브라우저 안에서
          처리되며, 결과물은 그대로 PMO·감리 제출본으로 사용 가능합니다.
        </p>
      </div>

      <DropZone
        dragOver={dragOver}
        setDragOver={setDragOver}
        onFiles={onFiles}
        phase={phase}
        fileName={fileName}
        errorMsg={errorMsg}
        onPickFile={() => fileRef.current?.click()}
        onReset={() => { setPhase("idle"); setErrorMsg(null); setFileName(null); }}
      />
      <input ref={fileRef} type="file" accept=".json,.yaml,.yml" style={{ display: "none" }}
        onChange={(e) => onFiles(e.target.files)} />

      <div style={{ marginTop: 24, display: "flex", gap: 12, alignItems: "stretch" }}>
        <div style={{ flex: 1, border: "1px solid var(--border)", background: "var(--surface)", padding: "16px 18px" }}>
          <div className="label" style={{ marginBottom: 10 }}>URL로 가져오기</div>
          {!showUrl ? (
            <button className="btn-ghost btn" style={{ padding: "8px 14px" }} onClick={() => setShowUrl(true)}>
              <span className="mono">[+]</span><span>URL 입력</span>
            </button>
          ) : (
            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, border: "1px solid var(--border-strong)", background: "var(--bg)", padding: "8px 12px" }}>
                <span className="mono" style={{ color: "var(--faint)" }}>https://</span>
                <input className="mono" placeholder="api.example.com/openapi.yaml" value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)} style={{ flex: 1, fontSize: 13 }} />
              </div>
              <button className="btn" onClick={loadUrl}>가져오기</button>
            </div>
          )}
        </div>

        <div style={{ flex: 1, border: "1px solid var(--border)", background: "var(--surface)", padding: "16px 18px" }}>
          <div className="label" style={{ marginBottom: 10 }}>샘플로 시작</div>
          <button className="btn-ghost btn" style={{ padding: "8px 14px" }} onClick={loadSample}>
            <span className="mono">[▶]</span><span>데모 OpenAPI 불러오기</span>
          </button>
        </div>
      </div>

      <div style={{ marginTop: 56 }}>
        <div className="label" style={{ marginBottom: 16 }}>지원 양식</div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <FormatBadge code="TTA.KO-10.0294" label="공공기관 표준 명세서" />
          <FormatBadge code="준비 중" label="금융권·대기업·감리 양식" muted />
        </div>
      </div>
    </div>
  );
}

interface DropZoneProps {
  dragOver: boolean;
  setDragOver: (v: boolean) => void;
  onFiles: (files: FileList | null) => void;
  phase: Phase;
  fileName: string | null;
  errorMsg: string | null;
  onPickFile: () => void;
  onReset: () => void;
}

function DropZone({ dragOver, setDragOver, onFiles, phase, fileName, errorMsg, onPickFile, onReset }: DropZoneProps) {
  const isError = phase === "error";
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); if (phase === "idle") onFiles(e.dataTransfer.files); }}
      style={{
        border: `1.5px ${dragOver ? "solid" : "dashed"} ${isError ? "var(--error)" : dragOver ? "var(--accent)" : "var(--border-strong)"}`,
        background: isError ? "var(--error-bg)" : dragOver ? "var(--accent-bg)" : "var(--surface)",
        padding: "56px 32px", position: "relative", transition: "all 0.15s ease", minHeight: 240,
      }}
    >
      <CornerTicks color={isError ? "var(--error)" : dragOver ? "var(--accent)" : "var(--border-strong)"} />
      {phase === "idle" && (
        <div style={{ textAlign: "center" }}>
          <div className="mono" style={{ fontSize: 11, color: "var(--faint)", marginBottom: 28, letterSpacing: "0.1em" }}>
            ─────  DROP ZONE  ─────
          </div>
          <div style={{ fontSize: 22, fontWeight: 500, marginBottom: 8 }}>여기에 파일을 끌어다 놓으세요</div>
          <div style={{ color: "var(--muted)", marginBottom: 28, fontSize: 14 }}>
            <span className="mono" style={{ color: "var(--accent)" }}>.json</span>
            <span className="mono" style={{ color: "var(--faint)", margin: "0 10px" }}>·</span>
            <span className="mono" style={{ color: "var(--accent)" }}>.yaml</span>
            <span className="mono" style={{ color: "var(--faint)", margin: "0 10px" }}>·</span>
            <span className="mono" style={{ color: "var(--accent)" }}>.yml</span>
            <span style={{ marginLeft: 20, color: "var(--faint)" }}>최대 10MB</span>
          </div>
          <button className="btn btn-primary btn-lg" onClick={onPickFile}>
            <span className="mono">[+]</span><span>파일 선택</span>
          </button>
          <div style={{ marginTop: 20, color: "var(--faint)", fontSize: 12 }}>
            또는 <span className="kbd">⌘</span> <span className="kbd">V</span> 로 붙여넣기
          </div>
        </div>
      )}
      {phase === "parsing" && (
        <div style={{ textAlign: "center" }}>
          <div className="mono" style={{ fontSize: 11, color: "var(--accent)", marginBottom: 28, letterSpacing: "0.1em" }}>
            ─────  PARSING  ─────
          </div>
          <div style={{ fontSize: 18, fontWeight: 500, marginBottom: 24 }}>
            <span className="mono" style={{ color: "var(--muted)" }}>{fileName}</span>
          </div>
          <ParseProgress />
        </div>
      )}
      {phase === "error" && (
        <div style={{ textAlign: "center" }}>
          <div className="mono" style={{ fontSize: 11, color: "var(--error)", marginBottom: 24, letterSpacing: "0.1em" }}>
            ─────  PARSE ERROR  ─────
          </div>
          <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 14 }}>파싱 실패</div>
          <div style={{ color: "var(--text)", fontFamily: "var(--font-mono)", fontSize: 12, background: "var(--bg)", border: "1px solid var(--border)", padding: "10px 14px", display: "inline-block", marginBottom: 20, textAlign: "left", maxWidth: 600 }}>
            <div style={{ color: "var(--error)" }}>
              <span style={{ color: "var(--faint)" }}>error:</span> {errorMsg}
            </div>
          </div>
          <div>
            <button className="btn" onClick={onReset}>
              <span className="mono">[↺]</span><span>다시 시도</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CornerTicks({ color }: { color: string }) {
  const s: React.CSSProperties = { position: "absolute", width: 14, height: 14 };
  return (
    <>
      <div style={{ ...s, top: -1, left: -1, borderTop: `2px solid ${color}`, borderLeft: `2px solid ${color}` }} />
      <div style={{ ...s, top: -1, right: -1, borderTop: `2px solid ${color}`, borderRight: `2px solid ${color}` }} />
      <div style={{ ...s, bottom: -1, left: -1, borderBottom: `2px solid ${color}`, borderLeft: `2px solid ${color}` }} />
      <div style={{ ...s, bottom: -1, right: -1, borderBottom: `2px solid ${color}`, borderRight: `2px solid ${color}` }} />
    </>
  );
}

function ParseProgress() {
  const stages = [
    "reading file...",
    "detecting format (yaml)...",
    "validating openapi 3.0 schema...",
    "extracting paths (24)...",
    "extracting components/schemas (18)...",
    "building intermediate AST...",
    "done.",
  ];
  const [shown, setShown] = useState(1);
  useEffect(() => {
    const t = setInterval(() => setShown((s) => Math.min(s + 1, stages.length)), 180);
    return () => clearInterval(t);
  }, [stages.length]);
  return (
    <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--muted)", background: "var(--bg)", border: "1px solid var(--border)", padding: "14px 18px", maxWidth: 460, margin: "0 auto", textAlign: "left" }}>
      {stages.slice(0, shown).map((s, i) => (
        <div key={i} style={{ display: "flex", gap: 10 }}>
          <span style={{ color: "var(--faint)" }}>{String(i + 1).padStart(2, "0")}</span>
          <span style={{ color: i === shown - 1 ? "var(--accent)" : "var(--muted)" }}>
            {i === shown - 1 && i < stages.length - 1 ? <Spinner /> : "✓"}
          </span>
          <span>{s}</span>
        </div>
      ))}
    </div>
  );
}

function Spinner() {
  const frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % frames.length), 80);
    return () => clearInterval(t);
  }, [frames.length]);
  return <span style={{ color: "var(--accent)" }}>{frames[i]}</span>;
}

function FormatBadge({ code, label, muted }: { code: string; label: string; muted?: boolean }) {
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: 10,
      border: "1px solid var(--border)", background: muted ? "transparent" : "var(--surface)",
      padding: "8px 14px", fontSize: 12, opacity: muted ? 0.6 : 1,
    }}>
      <span className="mono" style={{ color: muted ? "var(--faint)" : "var(--accent)", fontSize: 11 }}>{code}</span>
      {label && (
        <>
          <span style={{ color: "var(--faint)" }}>│</span>
          <span style={{ color: "var(--text)" }}>{label}</span>
        </>
      )}
    </div>
  );
}
