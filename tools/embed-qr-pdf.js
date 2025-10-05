/**
 * ฝัง QR ลง PDF (วาง URL ตรวจสอบ)
 *   node tools/embed-qr-pdf.js examples/sample.pdf --url "https://site/verify?certId=..."
 */
import fs from "fs";
import path from "path";
import { PDFDocument, rgb } from "pdf-lib";
import QRCode from "qrcode";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

const argv = yargs(hideBin(process.argv))
  .usage("$0 <pdf> --url <verifyURL>")
  .demandCommand(1)
  .option("url", { type: "string", demandOption: true })
  .option("posx", { type: "number", default: 36 })
  .option("posy", { type: "number", default: 36 })
  .option("size", { type: "number", default: 128 })
  .help().argv;

const pdfPath = path.resolve(argv._[0]);
const url = argv.url;

const bytes = fs.readFileSync(pdfPath);
const pdfDoc = await PDFDocument.load(bytes);
const page = pdfDoc.getPage(0);

const qrDataURL = await QRCode.toDataURL(url, { margin: 1 });
const base64 = qrDataURL.split(",")[1];
const qrImage = await pdfDoc.embedPng(Buffer.from(base64, "base64"));
const { width, height } = qrImage.scale(1);

const x = argv.posx;
const y = argv.posy;
const s = argv.size;
page.drawImage(qrImage, { x, y, width: s, height: s });
page.drawText("Scan to Verify", { x, y: y + s + 6, size: 10, color: rgb(0,0,0) });

const out = pdfPath.replace(/\.pdf$/i, ".qr.pdf");
const outBytes = await pdfDoc.save();
fs.writeFileSync(out, outBytes);
console.log("Wrote:", out);
