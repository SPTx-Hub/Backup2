/**
 * CSV headers: subject,uuid,pdfPath
 * ตัวอย่าง: examples/sample.csv
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { parse } from "csv-parse/sync";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const csvPath = process.argv[2] || path.join(__dirname, "..", "examples", "sample.csv");
const csv = fs.readFileSync(csvPath, "utf-8");
const rows = parse(csv, { columns: true, skip_empty_lines: true });

async function run() {
  for (const row of rows) {
    const cmd = `node ${path.join(__dirname, "make-cert-assets.js")} "${row.pdfPath}" --subject "${row.subject}" --uuid ${row.uuid}`;
    console.log("\n=== Running:", cmd);
    const { execSync } = await import("node:child_process");
    execSync(cmd, { stdio: "inherit" });
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
