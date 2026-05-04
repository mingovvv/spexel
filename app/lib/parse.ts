import yaml from "js-yaml";
import type {
  ChangelogRow,
  EndpointDetail,
  EndpointMethod,
  EndpointSummary,
  ErrorRow,
  ParamRow,
  ParsedSpec,
  SchemaRow,
  TagInfo,
} from "./types";

const HTTP_METHODS: EndpointMethod[] = ["GET", "POST", "PUT", "DELETE", "PATCH"];

interface RawSpec {
  swagger?: string;
  openapi?: string;
  info?: { title?: string; version?: string; "x-title-en"?: string };
  servers?: Array<{ url?: string; description?: string }>;
  host?: string;
  basePath?: string;
  schemes?: string[];
  tags?: Array<{ name?: string; description?: string }>;
  paths?: Record<string, Record<string, RawOperation>>;
  components?: { schemas?: Record<string, RawSchema> };
  definitions?: Record<string, RawSchema>;
  "x-changelog"?: ChangelogRow[];
}

interface RawOperation {
  summary?: string;
  description?: string;
  tags?: string[];
  parameters?: RawParameter[];
  requestBody?: {
    content?: Record<string, { schema?: RawSchema }>;
    required?: boolean;
  };
  responses?: Record<string, { description?: string; content?: Record<string, { schema?: RawSchema }> }>;
}

interface RawParameter {
  name: string;
  in: string;
  required?: boolean;
  description?: string;
  schema?: RawSchema;
  type?: string;
  example?: unknown;
}

interface RawSchema {
  type?: string;
  format?: string;
  title?: string;
  $ref?: string;
  example?: unknown;
  description?: string;
  required?: string[];
  properties?: Record<string, RawSchema>;
  items?: RawSchema;
  enum?: unknown[];
}

export class ParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ParseError";
  }
}

export async function parseOpenAPISource(args: {
  text: string;
  fileName: string;
  fileSize?: number;
}): Promise<ParsedSpec> {
  const { text, fileName, fileSize } = args;

  // 1) text → object (try YAML, which also accepts JSON)
  let raw: unknown;
  try {
    raw = yaml.load(text);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new ParseError(`파일을 YAML/JSON으로 읽지 못했습니다: ${msg}`);
  }

  if (!raw || typeof raw !== "object") {
    throw new ParseError("최상위가 객체가 아닙니다.");
  }

  const spec = raw as RawSpec;
  if (!spec.openapi && !spec.swagger) {
    throw new ParseError(
      "OpenAPI 스펙으로 인식할 수 없습니다. 'openapi' 또는 'swagger' 루트 키가 필요합니다."
    );
  }

  return normalize(spec, fileName, fileSize);
}

function normalize(spec: RawSpec, fileName: string, fileSize?: number): ParsedSpec {
  const title = spec.info?.title?.trim() || "(제목 없음)";
  const version = spec.info?.version?.trim() || "v0.0.0";
  const titleEn = spec.info?.["x-title-en"] || guessEnglishTitle(title);

  // servers
  let servers: string[];
  if (spec.servers && spec.servers.length) {
    servers = spec.servers.map((s) => s.url || "").filter(Boolean);
  } else if (spec.host) {
    const scheme = spec.schemes?.[0] || "https";
    servers = [`${scheme}://${spec.host}${spec.basePath || ""}`];
  } else {
    servers = [];
  }

  // endpoints
  const endpointList: EndpointSummary[] = [];
  if (spec.paths) {
    for (const [pathStr, pathItem] of Object.entries(spec.paths)) {
      if (!pathItem || typeof pathItem !== "object") continue;
      for (const method of HTTP_METHODS) {
        const op = pathItem[method.toLowerCase()];
        if (!op) continue;
        endpointList.push({
          method,
          path: pathStr,
          summary: op.summary?.trim() || op.description?.trim().split("\n")[0] || "(설명 없음)",
          tag: op.tags?.[0] || "기본",
        });
      }
    }
  }

  const tagSet = new Set<string>();
  endpointList.forEach((e) => tagSet.add(e.tag));
  spec.tags?.forEach((t) => t.name && tagSet.add(t.name));

  // tagsList: union of declared tags (with description) + tags inferred from operations.
  const declaredTagDescByName = new Map<string, string>();
  spec.tags?.forEach((t) => {
    if (t.name) declaredTagDescByName.set(t.name, (t.description ?? "").trim());
  });
  const tagsList: TagInfo[] = Array.from(tagSet).map((name) => ({
    name,
    description: declaredTagDescByName.get(name) ?? "",
  }));

  // schemasList: top-level schemas (3.x components/schemas or 2.0 definitions).
  const rawSchemas = spec.components?.schemas ?? spec.definitions ?? {};
  const schemasList: SchemaRow[] = Object.entries(rawSchemas).map(([name, s]) => ({
    name,
    type: s?.type || (s?.$ref ? "ref" : "object"),
    required: "Y",
    desc: s?.description?.trim() || "",
  }));

  const schemas = schemasList.length;

  // details: ALL endpoints (each with full param/response/error extraction)
  const details: EndpointDetail[] = endpointList.map((ep, i) =>
    buildDetail(spec, ep, i + 1)
  );

  // commonErrors: deduped union of every endpoint's 4xx/5xx
  const seen = new Set<string>();
  const commonErrors: ErrorRow[] = [];
  for (const d of details) {
    for (const e of d.errors) {
      const key = `${e.code}::${e.http}`;
      if (!seen.has(key)) {
        seen.add(key);
        commonErrors.push(e);
      }
    }
  }
  commonErrors.sort((a, b) => a.http.localeCompare(b.http) || a.code.localeCompare(b.code));

  // changelog (vendor extension)
  const changelog: ChangelogRow[] = Array.isArray(spec["x-changelog"])
    ? (spec["x-changelog"] as ChangelogRow[])
    : [];

  return {
    title,
    titleEn,
    version,
    servers,
    endpoints: endpointList.length,
    tags: tagSet.size,
    schemas,
    parsedAt: nowKst(),
    fileName,
    fileSize: formatBytes(fileSize ?? 0),
    endpointList,
    tagsList,
    schemasList,
    details,
    commonErrors,
    changelog,
  };
}

function buildDetail(spec: RawSpec, ep: EndpointSummary, index: number): EndpointDetail {
  const id = `API-${String(index).padStart(3, "0")}`;
  const op = spec.paths?.[ep.path]?.[ep.method.toLowerCase()];
  if (!op) {
    return {
      id,
      method: ep.method,
      path: ep.path,
      summary: ep.summary,
      tag: ep.tag,
      description: "",
      request: [],
      response: [],
      errors: [],
    };
  }

  // request: params + requestBody properties (top-level)
  const request: ParamRow[] = [];
  for (const p of op.parameters ?? []) {
    const pSchema = deref(spec, p.schema);
    const baseDesc = p.description?.trim() || (pSchema ? describeDesc(pSchema, p.name) : "");
    const where = p.in ? `[${p.in}]` : "";
    request.push({
      name: p.name,
      type: pSchema ? describeType(pSchema) : p.type || "string",
      required: p.required ? "Y" : "N",
      desc: [where, baseDesc].filter(Boolean).join(" "),
      example: stringifyExample(p.example ?? pickExample(pSchema ?? {})),
    });
  }
  const bodyRaw =
    op.requestBody?.content?.["application/json"]?.schema ??
    op.requestBody?.content?.["application/x-www-form-urlencoded"]?.schema;
  const body = deref(spec, bodyRaw);
  if (body?.properties) {
    const requiredSet = new Set(body.required ?? []);
    for (const [name, prop] of Object.entries(body.properties)) {
      request.push(propToParamRow(spec, name, prop, requiredSet.has(name)));
    }
  }

  // response: pick first 2xx with json schema
  const okEntry =
    Object.entries(op.responses ?? {}).find(
      ([code, r]) => /^2\d\d$/.test(code) && r?.content?.["application/json"]?.schema,
    ) ?? Object.entries(op.responses ?? {}).find(([code]) => /^2\d\d$/.test(code));
  const okResp = okEntry?.[1];
  const respSchema = deref(spec, okResp?.content?.["application/json"]?.schema);
  const response: ParamRow[] = [];
  if (respSchema?.properties) {
    const requiredSet = new Set(respSchema.required ?? []);
    for (const [name, prop] of Object.entries(respSchema.properties)) {
      response.push(propToParamRow(spec, name, prop, requiredSet.has(name)));
    }
  }

  // errors: 4xx/5xx responses
  const errors: ErrorRow[] = [];
  for (const [code, resp] of Object.entries(op.responses ?? {})) {
    if (/^[45]\d\d$/.test(code)) {
      errors.push({
        code: extractErrorCode(resp?.description) || `HTTP_${code}`,
        http: code,
        desc: resp?.description?.trim() || "",
      });
    }
  }

  return {
    id,
    method: ep.method,
    path: ep.path,
    summary: ep.summary,
    tag: ep.tag,
    description: op.description?.trim() || op.summary?.trim() || "",
    request,
    response,
    errors,
  };
}

/**
 * Resolve a single $ref like "#/components/schemas/Foo".
 * Returns null on miss or non-local refs (URL refs not supported in this MVP).
 */
function resolveRef(spec: RawSpec, ref: string): RawSchema | null {
  if (!ref.startsWith("#/")) return null;
  const parts = ref.slice(2).split("/").map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~"));
  let cur: unknown = spec;
  for (const p of parts) {
    if (cur && typeof cur === "object" && p in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return null;
    }
  }
  return cur as RawSchema;
}

/** Follow $ref one level if present. Guards against simple cycles via depth limit. */
function deref(spec: RawSpec, schema: RawSchema | undefined, depth = 0): RawSchema | undefined {
  if (!schema) return schema;
  if (!schema.$ref) return schema;
  if (depth >= 5) return schema; // cycle / depth guard
  const resolved = resolveRef(spec, schema.$ref);
  if (!resolved) return schema;
  return deref(spec, resolved, depth + 1);
}

function refName(ref: string): string {
  const parts = ref.split("/");
  return parts[parts.length - 1] || ref;
}

/**
 * Convert a single property schema into a flat ParamRow.
 * - Resolves $ref to get the underlying type
 * - Handles array<T> (shows "array<T>")
 * - For object refs, shows the schema name as type
 */
function propToParamRow(
  _spec: RawSpec,
  name: string,
  prop: RawSchema,
  required: boolean,
  prefix = "",
): ParamRow {
  return {
    name: `${prefix}${name}`,
    type: describeType(prop),
    required: required ? "Y" : "N",
    desc: describeDesc(prop, name),
    example: pickExample(prop),
  };
}

/**
 * Pick a sensible description, in priority:
 *   1. explicit description
 *   2. title (Pydantic auto-fills this; even "Email" reads better than empty)
 *   3. enum values (so the reader sees what's valid)
 * Enum values are appended in any case.
 */
function describeDesc(prop: RawSchema, _fieldName: string): string {
  const enumValues = prop.enum?.map((v) => String(v)) ?? [];
  const enumSuffix = enumValues.length ? `값: ${enumValues.join(" | ")}` : "";

  const base = prop.description?.trim() || prop.title?.trim() || "";
  if (base && enumSuffix) return `${base} (${enumSuffix})`;
  return base || enumSuffix;
}

function pickExample(prop: RawSchema): string {
  if (prop.example !== undefined) return stringifyExample(prop.example);
  if (prop.enum?.length) return String(prop.enum[0]);
  return "";
}

function describeType(prop: RawSchema): string {
  if (prop.$ref) return refName(prop.$ref);
  if (prop.type === "array") {
    const items = prop.items;
    if (!items) return "array";
    if (items.$ref) return `array<${refName(items.$ref)}>`;
    return `array<${items.type || "any"}>`;
  }
  const base = prop.type || (prop.$ref ? "ref" : "object");
  // Append format if present (string→email, integer→int64, string→date-time, etc.)
  return prop.format ? `${base} (${prop.format})` : base;
}

function extractErrorCode(description?: string): string | null {
  if (!description) return null;
  const m = description.match(/[A-Z][A-Z0-9_]{2,}/);
  return m ? m[0] : null;
}

function stringifyExample(v: unknown): string {
  if (v === undefined || v === null) return "";
  if (typeof v === "object") {
    try {
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  }
  return String(v);
}

function guessEnglishTitle(ko: string): string {
  return /[A-Za-z]/.test(ko) ? ko : "API Specification";
}

function nowKst(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
