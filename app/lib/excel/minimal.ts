/**
 * Minimal template — same building blocks as Standard but:
 *   - no 용어정의 sheet (5 sheets vs 6)
 *   - lighter theme (grey palette instead of green)
 *
 * Visual restraint comes mostly from the theme tokens; layout is unchanged.
 */
import type { Meta, ParsedSpec, TemplateTheme } from "../types";
import {
  buildChangelog,
  buildCover,
  buildDetail,
  buildEndpoints,
  buildErrors,
} from "./standard";

export async function buildMinimalWorkbook(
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

  buildCover(wb, spec, meta, theme);
  buildChangelog(wb, spec, theme);
  buildEndpoints(wb, spec, theme);
  buildDetail(wb, spec, theme);
  buildErrors(wb, spec, theme);

  return wb;
}
