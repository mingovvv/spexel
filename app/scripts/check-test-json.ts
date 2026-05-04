import { parseOpenAPISource } from "../lib/parse";
import { readFileSync } from "node:fs";

async function main() {
  const text = readFileSync("../test.json", "utf-8");
  const spec = await parseOpenAPISource({
    text,
    fileName: "test.json",
    fileSize: text.length,
  });
  console.log("title:", spec.title, "/ endpoints:", spec.endpoints, "/ details:", spec.details.length);
  console.log("\n=== first 3 details ===");
  spec.details.slice(0, 3).forEach((d) => {
    console.log(`\n[${d.id}] ${d.method} ${d.path}  (${d.tag})  — ${d.summary}`);
    console.log(`  request: ${d.request.length}, response: ${d.response.length}, errors: ${d.errors.length}`);
    if (d.request.length) {
      d.request.forEach((r) => console.log(`    req: ${r.name} : ${r.type} / ${r.required} — ${r.desc}`));
    }
    if (d.response.length) {
      d.response.forEach((r) => console.log(`    res: ${r.name} : ${r.type} / ${r.required} — ${r.desc}`));
    }
    if (d.errors.length) {
      d.errors.forEach((e) => console.log(`    err: ${e.code} @ ${e.http}`));
    }
  });
  const empty = spec.details.filter((d) => d.request.length === 0 && d.response.length === 0);
  console.log(`\n${empty.length}/${spec.details.length} endpoints still have no req/res.`);
  if (empty.length) {
    console.log("first empty:", empty[0].method, empty[0].path);
  }
  console.log("\ncommonErrors:", spec.commonErrors.length);
}
main();
