/**
 * Dev Dark template — 5 English-named sheets with a dark, monospace tone.
 * Reuses every Standard sub-builder via the `sheetName/title` opt so we get
 * consistent layout but different sheet labels.
 */
import type { Meta, ParsedSpec, TemplateTheme } from "../types";
import {
  buildCover,
  buildDetail,
  buildEndpoints,
  buildErrors,
  buildSchemas,
} from "./standard";

export async function buildDevDarkWorkbook(
  spec: ParsedSpec,
  meta: Meta,
  theme: TemplateTheme,
) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = meta.author || "spec·xlsx";
  wb.lastModifiedBy = meta.author || "spec·xlsx";
  wb.created = new Date();
  wb.modified = new Date();

  buildCover(wb, spec, meta, theme, { sheetName: "Overview" });
  buildEndpoints(wb, spec, theme, { sheetName: "Endpoints", title: "Endpoints" });
  buildDetail(wb, spec, theme, { sheetName: "Details" });
  buildSchemas(wb, spec, theme, { sheetName: "Schemas", title: "Schemas" });
  buildErrors(wb, spec, theme, { sheetName: "Errors", title: "Errors" });

  return wb;
}
