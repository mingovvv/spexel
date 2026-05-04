import ExcelJS from "exceljs";

async function main() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(process.argv[2]);
  console.log("Worksheets:", wb.worksheets.map(w => w.name));

  for (const ws of wb.worksheets) {
    console.log(`\n=== ${ws.name} ===`);
    console.log(`columns:`, ws.columns?.map(c => c?.width));
    console.log(`view:`, JSON.stringify(ws.views?.[0]));
    console.log(`row count:`, ws.rowCount);
    // dump first 12 rows summary
    for (let r = 1; r <= Math.min(ws.rowCount, 12); r++) {
      const row = ws.getRow(r);
      const cells: string[] = [];
      row.eachCell({ includeEmpty: false }, (cell, col) => {
        const fill = (cell.fill as any)?.fgColor?.argb || "";
        const bg = fill ? `[bg:${fill}]` : "";
        cells.push(`${String.fromCharCode(64+col)}=${JSON.stringify(cell.value)}${bg}`);
      });
      console.log(`  r${r}(h=${row.height}): ${cells.join(" | ")}`);
    }
  }
}
main();
