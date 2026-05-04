import type { Meta, ParsedSpec } from "../types";
import { getTemplate } from "../templates";
import { buildStandardWorkbook } from "./standard";
import { buildMinimalWorkbook } from "./minimal";
import { buildDevDarkWorkbook } from "./dev-dark";

export async function generateXlsx(args: {
  templateId: string;
  spec: ParsedSpec;
  meta: Meta;
}): Promise<Blob> {
  const { templateId, spec, meta } = args;
  const template = getTemplate(templateId);

  let wb;
  switch (template.id) {
    case "minimal":
      wb = await buildMinimalWorkbook(spec, meta, template.theme);
      break;
    case "dev-dark":
      wb = await buildDevDarkWorkbook(spec, meta, template.theme);
      break;
    case "standard":
    default:
      wb = await buildStandardWorkbook(spec, meta, template.theme);
      break;
  }

  const buffer = await wb.xlsx.writeBuffer();
  return new Blob([buffer as ArrayBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 0);
}

export function safeFileName(meta: Meta, version: string): string {
  const slug = (meta.project || "spec").replace(/[^\p{L}\p{N}_.-]+/gu, "_").slice(0, 40);
  const date = new Date().toISOString().slice(0, 10);
  return `${slug}_${version}_${date}.xlsx`;
}
