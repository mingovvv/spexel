export type EndpointMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

export interface EndpointSummary {
  method: EndpointMethod;
  path: string;
  summary: string;
  tag: string;
}

export interface ParamRow {
  name: string;
  type: string;
  required: "Y" | "N";
  desc: string;
  example: string;
}

export interface ErrorRow {
  code: string;
  http: string;
  desc: string;
}

export interface ChangelogRow {
  ver: string;
  date: string;
  author: string;
  desc: string;
}

export interface TagInfo {
  name: string;
  description: string;
}

export interface SchemaRow {
  name: string;
  type: string;
  required: "Y" | "N";
  desc: string;
}

export interface EndpointDetail {
  id: string;
  method: EndpointMethod;
  path: string;
  summary: string;
  description: string;
  tag: string;
  request: ParamRow[];
  response: ParamRow[];
  errors: ErrorRow[];
}

export interface ParsedSpec {
  title: string;
  titleEn: string;
  version: string;
  servers: string[];
  endpoints: number;
  tags: number;
  schemas: number;
  parsedAt: string;
  fileName: string;
  fileSize: string;
  endpointList: EndpointSummary[];
  tagsList: TagInfo[];
  schemasList: SchemaRow[];
  details: EndpointDetail[];
  commonErrors: ErrorRow[];
  changelog: ChangelogRow[];
}

export type LabelKind = "primary" | "warn" | "muted";

/**
 * Color/font/layout tokens shared by both the on-screen preview and the
 * .xlsx output. Colors are 6-char hex without "#" so they pass straight
 * to ExcelJS argb; preview prepends "#" when applying via inline style.
 */
export interface TemplateTheme {
  /** Sans-serif font family used in cells. */
  font: string;
  /** Monospace font for codes/IDs. */
  fontMono: string;

  /** Background of header rows. */
  headerFill: string;
  /** Text color used on top of `headerFill`. */
  headerColor: string;

  /** Default body cell background (usually white, dark in Dev). */
  cellBg: string;
  /** Default body text color (dark on light, light on dark). */
  cellColor: string;

  /** Background of even-row alternating zebra stripes. */
  zebraFill: string;

  /** Cell border color (the thin grid). */
  cellBorder: string;
  /** Border color used around header rows. */
  headerBorder: string;

  /** API-detail group header band (the band over each endpoint). */
  groupHeaderBg: string;
  groupHeaderFg: string;

  /** Optional brand bar drawn at the very top of the cover sheet. */
  brandBar: { color: string; height: number } | null;

  // --- layout/structural tokens (B-level theming) ---

  /** Show "1, 2, 3…" row numbers in the preview & Excel. Minimal=false. */
  showRowNumbers: boolean;
  /** Show "A, B, C…" column letters in the preview & Excel. Minimal=false. */
  showColumnLetters: boolean;
  /** Cell border style. "none" still draws header underline if headerStyle=underline. */
  borderStyle: "solid" | "dashed" | "none";
  /** Header row visual: filled background vs underline-only. */
  headerStyle: "filled" | "underline";
  /** Inner horizontal padding inside body cells (px). */
  cellPadding: number;
  /** Default body row height (px). */
  rowHeight: number;
  /** Whether to apply zebra striping at all (Minimal=false to fully calm). */
  zebra: boolean;
}

export interface Template {
  id: string;
  name: string;
  code: string;
  sheets: number;
  sheetList: string[];
  label: string;
  labelKind: LabelKind;
  desc: string;
  theme: TemplateTheme;
}

export interface Meta {
  project: string;
  version: string;
  author: string;
  org: string;
  logoName: string | null;
  /** Data URL ("data:image/png;base64,...") so we can render an <img> in
   * the preview and pass the base64 portion to ExcelJS. */
  logoData: string | null;
}
