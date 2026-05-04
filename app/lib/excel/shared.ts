/**
 * Theme-aware ExcelJS helpers shared by every template builder.
 *
 * Each function accepts a TemplateTheme so templates can customize colors
 * (header fill, zebra, borders, fonts) without duplicating the geometry/layout
 * code. Geometry (column widths, merge ranges, sheet titles) belongs in the
 * template builder; tokens belong here.
 */
import type ExcelJSNS from "exceljs";
import type { Meta, TemplateTheme } from "../types";

type BorderStyle = "thin" | "medium" | "thick" | "dashed" | "double";

export function thin(color: string): { style: BorderStyle; color: { argb: string } } {
  return { style: "thin", color: { argb: color } };
}

/** Map our high-level theme token to an ExcelJS BorderStyle. */
function themeBorderStyle(theme: TemplateTheme): BorderStyle | "none" {
  if (theme.borderStyle === "solid") return "thin";
  if (theme.borderStyle === "dashed") return "dashed";
  return "none";
}

export function applyAllBorders(cell: ExcelJSNS.Cell, color: string, theme?: TemplateTheme) {
  if (theme) {
    const style = themeBorderStyle(theme);
    if (style === "none") {
      cell.border = {};
      return;
    }
    const b = { style, color: { argb: color } };
    cell.border = { top: b, bottom: b, left: b, right: b };
    return;
  }
  // legacy: solid thin
  const b = thin(color);
  cell.border = { top: b, bottom: b, left: b, right: b };
}

export function solidFill(argb: string): ExcelJSNS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb } };
}

/** Embed user-uploaded logo (data URL) onto a sheet, or no-op if absent. */
export function embedLogo(
  wb: ExcelJSNS.Workbook,
  ws: ExcelJSNS.Worksheet,
  meta: Meta,
  anchor: { tl: { col: number; row: number }; ext: { width: number; height: number } },
) {
  if (!meta.logoData) return;
  const m = meta.logoData.match(/^data:image\/(png|jpe?g|gif);base64,(.+)$/i);
  if (!m) return;
  const ext = (m[1].toLowerCase() === "jpg" ? "jpeg" : m[1].toLowerCase()) as
    | "png"
    | "jpeg"
    | "gif";
  const imageId = wb.addImage({ base64: m[2], extension: ext });
  ws.addImage(imageId, anchor);
}

export function setTitle(cell: ExcelJSNS.Cell, value: string, theme: TemplateTheme) {
  cell.value = value;
  cell.font = { name: theme.font, size: 16, bold: true };
  cell.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
}

export function setHeaderRow(
  ws: ExcelJSNS.Worksheet,
  row: number,
  labels: string[],
  theme: TemplateTheme,
) {
  labels.forEach((label, i) => {
    const col = colLetter(i);
    const cell = ws.getCell(`${col}${row}`);
    cell.value = label;
    cell.font = { name: theme.font, size: 11, bold: true, color: { argb: theme.headerColor } };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    if (theme.headerStyle === "filled") {
      cell.fill = solidFill(theme.headerFill);
      applyAllBorders(cell, theme.headerBorder, theme);
    } else {
      // underline: no fill, just a bold bottom rule
      cell.border = {
        bottom: { style: "medium", color: { argb: theme.headerBorder } },
      };
    }
  });
}

export interface BodyOpts {
  center?: boolean;
  bold?: boolean;
  mono?: boolean;
  color?: string;
  size?: number;
}

export function putBody(
  ws: ExcelJSNS.Worksheet,
  addr: string,
  value: string,
  theme: TemplateTheme,
  opts: BodyOpts = {},
) {
  const cell = ws.getCell(addr);
  cell.value = value;
  cell.font = {
    name: opts.mono ? theme.fontMono : theme.font,
    size: opts.size ?? 11,
    bold: !!opts.bold,
    color: { argb: opts.color ?? theme.cellColor },
  };
  cell.alignment = {
    horizontal: opts.center ? "center" : "left",
    vertical: "middle",
    indent: opts.center ? 0 : 1,
    wrapText: false,
  };
  // dark themes need an explicit cell fill so the body isn't transparent
  if (theme.cellBg !== "FFFFFF") cell.fill = solidFill(theme.cellBg);
  applyAllBorders(cell, theme.cellBorder, theme);
}

export function putLabel(
  ws: ExcelJSNS.Worksheet,
  addr: string,
  value: string,
  theme: TemplateTheme,
  opts: { center?: boolean } = {},
) {
  const cell = ws.getCell(addr);
  cell.value = value;
  cell.font = { name: theme.font, size: 11, bold: true, color: { argb: theme.headerColor } };
  cell.alignment = {
    horizontal: opts.center !== false ? "center" : "left",
    vertical: "middle",
  };
  if (theme.headerStyle === "filled") {
    cell.fill = solidFill(theme.headerFill);
  }
  applyAllBorders(cell, theme.cellBorder, theme);
}

export function putValue(
  ws: ExcelJSNS.Worksheet,
  addr: string,
  value: string,
  theme: TemplateTheme,
  opts: { mono?: boolean; color?: string; bold?: boolean } = {},
) {
  const cell = ws.getCell(addr);
  cell.value = value;
  cell.font = {
    name: opts.mono ? theme.fontMono : theme.font,
    size: 11,
    bold: !!opts.bold,
    color: { argb: opts.color ?? theme.cellColor },
  };
  cell.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
  if (theme.cellBg !== "FFFFFF") cell.fill = solidFill(theme.cellBg);
  applyAllBorders(cell, theme.cellBorder, theme);
}

export function zebra(ws: ExcelJSNS.Worksheet, row: number, cols: number, theme: TemplateTheme) {
  if (!theme.zebra) return;
  for (let c = 1; c <= cols; c++) {
    const cell = ws.getCell(row, c);
    if (
      !cell.fill ||
      (cell.fill as ExcelJSNS.FillPattern).fgColor?.argb !== theme.headerFill
    ) {
      cell.fill = solidFill(theme.zebraFill);
    }
  }
}

export function colLetter(i: number) {
  return String.fromCharCode(65 + i);
}

/** Method-color hex (used for tinted method labels in API lists/headers). */
export function methodHex(m: string): string {
  return ({
    GET: "2D7A4F",
    POST: "1E5A8C",
    PUT: "A56B1D",
    DELETE: "A53636",
    PATCH: "7A3D8C",
  } as Record<string, string>)[m] || "1F2730";
}

/** Build the views array for `wb.addWorksheet`, honoring theme tokens. */
export function sheetView(theme: TemplateTheme): Partial<ExcelJSNS.WorksheetView> {
  return {
    showGridLines: false,
    showRowColHeaders: theme.showColumnLetters || theme.showRowNumbers,
  };
}

export function todayString(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
