"use client";

import { useRouter } from "next/navigation";

export default function EmptyState() {
  const router = useRouter();
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "calc(100vh - 140px)",
        padding: 40,
      }}
    >
      <div className="mono" style={{ color: "var(--faint)", fontSize: 12, marginBottom: 16 }}>
        ─── EMPTY STATE ───
      </div>
      <div style={{ fontSize: 18, fontWeight: 500, marginBottom: 8 }}>
        아직 불러온 OpenAPI 스펙이 없습니다
      </div>
      <div style={{ color: "var(--muted)", fontSize: 13, marginBottom: 24 }}>
        먼저 스펙 파일을 업로드해주세요.
      </div>
      <button className="btn btn-primary" onClick={() => router.push("/")}>
        <span className="mono">[←]</span>
        <span>업로드 페이지로</span>
      </button>
    </div>
  );
}
