import { parseOpenAPISource } from "../lib/parse";
import { PETSTORE_YAML } from "../lib/sample-petstore";

async function main() {
  const spec = await parseOpenAPISource({
    text: PETSTORE_YAML,
    fileName: "sample.yaml",
    fileSize: PETSTORE_YAML.length,
  });
  console.log(`title: ${spec.title} v${spec.version}`);
  console.log(`endpoints: ${spec.endpoints} | tags: ${spec.tags} | schemas: ${spec.schemas} | servers: ${spec.servers.length} | changelog: ${spec.changelog.length}`);
  console.log("commonErrors:", spec.commonErrors.map(e => `${e.code}@${e.http}`).join(", "));
  console.log();
  spec.details.forEach((d) => {
    console.log(`[${d.id}] ${d.method} ${d.path}  (${d.tag})  — ${d.summary}`);
    console.log(`    req: ${d.request.length}, res: ${d.response.length}, err: ${d.errors.length}`);
    d.request.forEach(r => console.log(`      req | ${r.name} : ${r.type} / ${r.required} | ${r.desc} | ex: ${r.example}`));
    d.response.forEach(r => console.log(`      res | ${r.name} : ${r.type} / ${r.required} | ${r.desc} | ex: ${r.example}`));
  });
}
main();
