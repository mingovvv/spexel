import { parseOpenAPISource } from "../lib/parse";
import { PETSTORE_YAML } from "../lib/sample-petstore";

async function main() {
  const spec = await parseOpenAPISource({
    text: PETSTORE_YAML,
    fileName: "petstore.openapi.yaml",
    fileSize: PETSTORE_YAML.length,
  });
  console.log("title:", spec.title, "/ endpoints:", spec.endpoints, "/ details:", spec.details.length);
  spec.details.forEach((d) => {
    console.log(`\n[${d.id}] ${d.method} ${d.path}  (${d.tag})  — ${d.summary}`);
    console.log(`  request: ${d.request.length}, response: ${d.response.length}, errors: ${d.errors.length}`);
    if (d.request.length) console.log("    req:", d.request.map((r) => `${r.name}:${r.type}/${r.required}`).join(", "));
    if (d.response.length) console.log("    res:", d.response.map((r) => `${r.name}:${r.type}/${r.required}`).join(", "));
    if (d.errors.length) console.log("    err:", d.errors.map((e) => `${e.code}@${e.http}`).join(", "));
  });
  console.log("\ncommonErrors:", spec.commonErrors);
}
main();
