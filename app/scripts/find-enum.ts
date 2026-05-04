import { parseOpenAPISource } from "../lib/parse";
import { readFileSync } from "node:fs";

async function main() {
  const text = readFileSync("../test.json", "utf-8");
  const spec = await parseOpenAPISource({ text, fileName: "test.json", fileSize: text.length });
  for (const d of spec.details) {
    const enumRows = [...d.request, ...d.response].filter((r) => r.desc.includes("값:"));
    if (enumRows.length) {
      console.log(`\n[${d.id}] ${d.method} ${d.path}`);
      enumRows.forEach((r) => console.log(`  ${r.name} : ${r.type}  ${r.required}  | desc: ${r.desc} | example: ${r.example}`));
    }
  }
}
main();
