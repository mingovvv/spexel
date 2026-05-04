"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

export default function StepBar() {
  const pathname = usePathname();
  let current = 0;
  if (pathname.startsWith("/templates")) current = 1;
  if (pathname.startsWith("/preview")) current = 2;

  const steps = [
    { n: "01", label: "UPLOAD",   route: "/" },
    { n: "02", label: "TEMPLATE", route: "/templates" },
    { n: "03", label: "PREVIEW",  route: "/preview" },
  ];

  return (
    <div className="steps">
      {steps.map((s, i) => {
        const cls = i === current ? "step active" : i < current ? "step done" : "step";
        return (
          <Link key={s.n} href={s.route} className={cls} style={{ color: "inherit" }}>
            <span className="num">{i < current ? "✓" : s.n}</span>
            <span>{s.label}</span>
          </Link>
        );
      })}
      <div style={{ flex: 1, borderRight: "1px solid var(--border)" }}></div>
      <div className="step" style={{ color: "var(--faint)" }}>
        <span className="mono">↹</span>
        <span>navigate</span>
      </div>
    </div>
  );
}
