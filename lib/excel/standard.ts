import type ExcelJSNS from "exceljs";
import type { Meta, ParsedSpec, TemplateTheme } from "../types";
import {
  applyAllBorders,
  embedLogo,
  methodHex,
  putBody,
  putLabel,
  putValue,
  setHeaderRow,
  setTitle,
  sheetView,
  solidFill,
  todayString,
  zebra,
} from "./shared";

export async function buildStandardWorkbook(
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
  buildTerms(wb, spec, theme);
  buildEndpoints(wb, spec, theme);
  buildDetail(wb, spec, theme);
  buildErrors(wb, spec, theme);

  return wb;
}

export function buildCover(
  wb: ExcelJSNS.Workbook,
  spec: ParsedSpec,
  meta: Meta,
  theme: TemplateTheme,
  opts: { sheetName?: string } = {},
) {
  const ws = wb.addWorksheet(opts.sheetName ?? "표지", {
    views: [sheetView(theme)],
    pageSetup: { orientation: "portrait", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 1 },
  });

  ws.columns = [
    { width: 8 }, { width: 18 }, { width: 22 }, { width: 30 }, { width: 18 }, { width: 14 },
  ];

  embedLogo(wb, ws, meta, { tl: { col: 0, row: 0 }, ext: { width: 140, height: 50 } });

  // Optional brand bar at the very top (rendered above row 1 if theme requests it)
  if (theme.brandBar) {
    ws.getRow(1).height = theme.brandBar.height;
    ws.mergeCells("A1:F1");
    const bar = ws.getCell("A1");
    bar.fill = solidFill(theme.brandBar.color);
    applyAllBorders(bar, theme.brandBar.color);
  }

  ws.mergeCells("B2:F2");
  const title = ws.getCell("B2");
  title.value = `${meta.project} API 명세서`;
  title.font = { name: theme.font, size: 22, bold: true };
  title.alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(2).height = 56;

  let row = 4;
  putLabel(ws, `B${row}`, "문서번호", theme);
  ws.mergeCells(`C${row}:D${row}`);
  putValue(ws, `C${row}`, `API-SPEC-${meta.version}`, theme, { mono: true });
  row++;

  putLabel(ws, `B${row}`, "프로젝트명", theme);
  ws.mergeCells(`C${row}:D${row}`);
  putValue(ws, `C${row}`, meta.project, theme);
  row++;

  putLabel(ws, `B${row}`, "버전", theme);
  putValue(ws, `C${row}`, meta.version, theme, { mono: true });
  putLabel(ws, `D${row}`, "작성일자", theme);
  ws.mergeCells(`E${row}:F${row}`);
  putValue(ws, `E${row}`, todayString(), theme, { mono: true });
  row++;

  putLabel(ws, `B${row}`, "작성자", theme);
  putValue(ws, `C${row}`, meta.author, theme);
  putLabel(ws, `D${row}`, "소속", theme);
  ws.mergeCells(`E${row}:F${row}`);
  putValue(ws, `E${row}`, meta.org, theme);
  row++;

  putLabel(ws, `B${row}`, "발주기관", theme);
  ws.mergeCells(`C${row}:F${row}`);
  putValue(ws, `C${row}`, "", theme);
  row++;

  // tiny footer note (a few rows below the meta block)
  row += 4;
  ws.mergeCells(`B${row}:F${row}`);
  const fnote = ws.getCell(`B${row}`);
  fnote.value = `생성: spec·xlsx · ${spec.fileName} · ${spec.parsedAt}`;
  fnote.font = { name: theme.font, size: 9, color: { argb: "888888" }, italic: true };
  fnote.alignment = { horizontal: "right", vertical: "middle" };
}

export function buildChangelog(
  wb: ExcelJSNS.Workbook,
  spec: ParsedSpec,
  theme: TemplateTheme,
  opts: { sheetName?: string; title?: string } = {},
) {
  const sheetName = opts.sheetName ?? "개정이력";
  const ws = wb.addWorksheet(sheetName, { views: [sheetView(theme)] });
  ws.columns = [{ width: 8 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 60 }];

  ws.mergeCells("A1:E1");
  setTitle(ws.getCell("A1"), opts.title ?? sheetName, theme);
  ws.getRow(1).height = 32;

  setHeaderRow(ws, 2, ["No.", "버전", "개정일자", "작성자", "주요 변경 사항"], theme);

  const items = spec.changelog.length
    ? spec.changelog
    : [{ ver: spec.version, date: todayString(), author: "—", desc: "최초 작성" }];

  items.forEach((c, i) => {
    const row = i + 3;
    putBody(ws, `A${row}`, String(i + 1), theme, { center: true, mono: true });
    putBody(ws, `B${row}`, c.ver, theme, { center: true, mono: true });
    putBody(ws, `C${row}`, c.date, theme, { center: true, mono: true });
    putBody(ws, `D${row}`, c.author, theme, { center: true });
    putBody(ws, `E${row}`, c.desc, theme);
    if (i % 2 === 1) zebra(ws, row, 5, theme);
  });
}

export function buildTerms(
  wb: ExcelJSNS.Workbook,
  spec: ParsedSpec,
  theme: TemplateTheme,
  opts: { sheetName?: string; title?: string } = {},
) {
  const sheetName = opts.sheetName ?? "용어정의";
  const ws = wb.addWorksheet(sheetName, { views: [sheetView(theme)] });
  ws.columns = [{ width: 8 }, { width: 22 }, { width: 22 }, { width: 60 }];

  ws.mergeCells("A1:D1");
  setTitle(ws.getCell("A1"), opts.title ?? sheetName, theme);
  ws.getRow(1).height = 32;

  setHeaderRow(ws, 2, ["No.", "용어 (한)", "용어 (영)", "정의"], theme);

  const terms = spec.tagsList;
  if (terms.length === 0) {
    const row = 3;
    putBody(ws, `A${row}`, "—", theme, { center: true, mono: true, color: "888888" });
    ws.mergeCells(`B${row}:D${row}`);
    putBody(ws, `B${row}`, "(태그 정의 없음 — OpenAPI tags 또는 x-terms 확장을 추가하세요)", theme, { color: "888888" });
    return;
  }

  terms.forEach((t, i) => {
    const row = i + 3;
    putBody(ws, `A${row}`, String(i + 1), theme, { center: true, mono: true });
    putBody(ws, `B${row}`, t.name, theme, { bold: true });
    putBody(ws, `C${row}`, t.name, theme, { mono: true });
    putBody(ws, `D${row}`, t.description || "(설명 없음)", theme, t.description ? {} : { color: "888888" });
    if (i % 2 === 1) zebra(ws, row, 4, theme);
  });
}

export function buildEndpoints(
  wb: ExcelJSNS.Workbook,
  spec: ParsedSpec,
  theme: TemplateTheme,
  opts: { sheetName?: string; title?: string } = {},
) {
  const sheetName = opts.sheetName ?? "API 목록";
  const ws = wb.addWorksheet(sheetName, { views: [sheetView(theme)] });
  ws.columns = [
    { width: 6 }, { width: 10 }, { width: 36 }, { width: 28 }, { width: 14 }, { width: 12 },
  ];

  ws.mergeCells("A1:F1");
  setTitle(ws.getCell("A1"), opts.title ?? sheetName, theme);
  ws.getRow(1).height = 32;

  setHeaderRow(ws, 2, ["No.", "Method", "URI", "기능명", "구분", "인증"], theme);

  spec.endpointList.forEach((e, i) => {
    const row = i + 3;
    putBody(ws, `A${row}`, String(i + 1).padStart(3, "0"), theme, { center: true, mono: true });
    const m = ws.getCell(`B${row}`);
    m.value = e.method;
    m.font = { name: theme.font, size: 11, bold: true, color: { argb: methodHex(e.method) } };
    m.alignment = { horizontal: "center", vertical: "middle" };
    applyAllBorders(m, theme.cellBorder);
    putBody(ws, `C${row}`, e.path, theme, { mono: true });
    putBody(ws, `D${row}`, e.summary, theme);
    putBody(ws, `E${row}`, e.tag, theme, { center: true });
    putBody(ws, `F${row}`, "Bearer", theme, { center: true, mono: true });
    if (i % 2 === 1) zebra(ws, row, 6, theme);
  });
}

export function buildDetail(
  wb: ExcelJSNS.Workbook,
  spec: ParsedSpec,
  theme: TemplateTheme,
  opts: { sheetName?: string } = {},
) {
  const ws = wb.addWorksheet(opts.sheetName ?? "API 상세", { views: [sheetView(theme)] });
  ws.columns = [
    { width: 12 }, { width: 16 }, { width: 14 }, { width: 16 }, { width: 32 }, { width: 22 },
  ];

  if (spec.details.length === 0) {
    putBody(ws, "A1", "(파싱된 endpoint가 없습니다)", theme, { color: "888888" });
    return;
  }

  let row = 1;
  for (const [idx, d] of spec.details.entries()) {
    if (idx > 0) {
      const spacer = ws.getRow(row);
      spacer.height = 18;
      ws.mergeCells(`A${row}:F${row}`);
      const sCell = ws.getCell(`A${row}`);
      sCell.fill = solidFill("E5E9F0");
      sCell.border = {};
      row++;
    }

    // Group header — band with method box + dark band
    ws.getRow(row).height = 26;
    const methodCell = ws.getCell(`A${row}`);
    methodCell.value = d.method;
    methodCell.font = { name: theme.fontMono, size: 11, bold: true, color: { argb: "FFFFFF" } };
    methodCell.alignment = { horizontal: "center", vertical: "middle" };
    methodCell.fill = solidFill(methodHex(d.method));
    applyAllBorders(methodCell, theme.groupHeaderBg);

    ws.mergeCells(`B${row}:F${row}`);
    const headerCell = ws.getCell(`B${row}`);
    headerCell.value = `[${d.id}]  ${d.path}    ·  ${d.tag}`;
    headerCell.font = { name: theme.font, size: 12, bold: true, color: { argb: theme.groupHeaderFg } };
    headerCell.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
    headerCell.fill = solidFill(theme.groupHeaderBg);
    applyAllBorders(headerCell, theme.groupHeaderBg);
    row++;

    // Meta block
    putLabel(ws, `A${row}`, "API ID", theme);
    putValue(ws, `B${row}`, d.id, theme, { mono: true });
    putLabel(ws, `C${row}`, "Method", theme);
    putValue(ws, `D${row}`, d.method, theme, { mono: true, color: methodHex(d.method), bold: true });
    ws.mergeCells(`E${row}:F${row}`);
    putValue(ws, `E${row}`, d.tag, theme, { color: "605E5C" });
    row++;

    putLabel(ws, `A${row}`, "URI", theme);
    ws.mergeCells(`B${row}:F${row}`);
    putValue(ws, `B${row}`, d.path, theme, { mono: true });
    row++;

    putLabel(ws, `A${row}`, "기능명", theme);
    ws.mergeCells(`B${row}:F${row}`);
    putValue(ws, `B${row}`, d.summary, theme);
    row++;

    putLabel(ws, `A${row}`, "설명", theme);
    ws.mergeCells(`B${row}:F${row}`);
    putValue(ws, `B${row}`, d.description || "—", theme);
    row++;

    // Request section
    ws.mergeCells(`A${row}:F${row}`);
    const reqTitle = ws.getCell(`A${row}`);
    reqTitle.value = "■ 요청 (Request)";
    reqTitle.font = { name: theme.font, size: 13, bold: true };
    reqTitle.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
    row++;

    setHeaderRow(ws, row, ["No.", "항목명", "타입", "필수", "설명", "예시"], theme);
    row++;

    const reqList = d.request.length
      ? d.request
      : [{ name: "—", type: "—", required: "N" as const, desc: "(요청 파라미터 없음)", example: "" }];
    reqList.forEach((r, i) => {
      putBody(ws, `A${row}`, String(i + 1), theme, { center: true, mono: true });
      putBody(ws, `B${row}`, r.name, theme, { mono: true });
      putBody(ws, `C${row}`, r.type, theme, { mono: true, color: "1E5A8C" });
      putBody(ws, `D${row}`, r.required, theme, { center: true, bold: true, color: r.required === "Y" ? "A53636" : "888888" });
      putBody(ws, `E${row}`, r.desc, theme);
      putBody(ws, `F${row}`, r.example, theme, { mono: true, color: "605E5C", size: 10 });
      if (i % 2 === 1) zebra(ws, row, 6, theme);
      row++;
    });

    // Response section
    ws.mergeCells(`A${row}:F${row}`);
    const respTitle = ws.getCell(`A${row}`);
    respTitle.value = "■ 응답 (Response)";
    respTitle.font = { name: theme.font, size: 13, bold: true };
    respTitle.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
    row++;

    setHeaderRow(ws, row, ["No.", "항목명", "타입", "필수", "설명", "예시"], theme);
    row++;

    const respList = d.response.length
      ? d.response
      : [{ name: "—", type: "—", required: "N" as const, desc: "(응답 정의 없음)", example: "" }];
    respList.forEach((r, i) => {
      putBody(ws, `A${row}`, String(i + 1), theme, { center: true, mono: true });
      putBody(ws, `B${row}`, r.name, theme, { mono: true });
      putBody(ws, `C${row}`, r.type, theme, { mono: true, color: "1E5A8C" });
      putBody(ws, `D${row}`, r.required, theme, { center: true, bold: true, color: r.required === "Y" ? "A53636" : "888888" });
      putBody(ws, `E${row}`, r.desc, theme);
      putBody(ws, `F${row}`, r.example, theme, { mono: true, color: "605E5C", size: 10 });
      if (i % 2 === 1) zebra(ws, row, 6, theme);
      row++;
    });
  }
}

export function buildErrors(
  wb: ExcelJSNS.Workbook,
  spec: ParsedSpec,
  theme: TemplateTheme,
  opts: { sheetName?: string; title?: string } = {},
) {
  const sheetName = opts.sheetName ?? "공통 응답코드";
  const ws = wb.addWorksheet(sheetName, { views: [sheetView(theme)] });
  ws.columns = [{ width: 6 }, { width: 28 }, { width: 14 }, { width: 50 }, { width: 18 }];

  ws.mergeCells("A1:E1");
  setTitle(ws.getCell("A1"), opts.title ?? sheetName, theme);
  ws.getRow(1).height = 32;

  setHeaderRow(ws, 2, ["No.", "오류 코드", "HTTP Status", "설명", "대응 조치"], theme);

  const list = spec.commonErrors.length
    ? spec.commonErrors
    : [{ code: "(정의된 오류 없음)", http: "—", desc: "" }];

  list.forEach((e, i) => {
    const row = i + 3;
    putBody(ws, `A${row}`, String(i + 1), theme, { center: true, mono: true });
    putBody(ws, `B${row}`, e.code, theme, { mono: true, color: "A53636", bold: true });
    putBody(ws, `C${row}`, e.http, theme, { center: true, mono: true });
    putBody(ws, `D${row}`, e.desc, theme);
    putBody(ws, `E${row}`, "재시도 후 문의", theme, { color: "605E5C" });
    if (i % 2 === 1) zebra(ws, row, 5, theme);
  });
}

export function buildSchemas(
  wb: ExcelJSNS.Workbook,
  spec: ParsedSpec,
  theme: TemplateTheme,
  opts: { sheetName?: string; title?: string } = {},
) {
  const sheetName = opts.sheetName ?? "데이터 모델";
  const ws = wb.addWorksheet(sheetName, { views: [sheetView(theme)] });
  ws.columns = [{ width: 6 }, { width: 32 }, { width: 16 }, { width: 10 }, { width: 50 }];

  ws.mergeCells("A1:E1");
  setTitle(ws.getCell("A1"), opts.title ?? sheetName, theme);
  ws.getRow(1).height = 32;

  setHeaderRow(ws, 2, ["No.", "스키마명", "타입", "필수", "설명"], theme);

  const rows = spec.schemasList.length
    ? spec.schemasList
    : [{ name: "—", type: "—", required: "N" as const, desc: "(components/schemas 정의 없음)" }];

  rows.forEach((r, i) => {
    const row = i + 3;
    putBody(ws, `A${row}`, String(i + 1), theme, { center: true, mono: true });
    putBody(ws, `B${row}`, r.name, theme, { mono: true });
    putBody(ws, `C${row}`, r.type, theme, { mono: true, color: "1E5A8C" });
    putBody(ws, `D${row}`, r.required, theme, { center: true, bold: true, color: r.required === "Y" ? "A53636" : "888888" });
    putBody(ws, `E${row}`, r.desc, theme);
    if (i % 2 === 1) zebra(ws, row, 5, theme);
  });
}
