/**
 * ใช้แบบเดี่ยว: อัปโหลด PDF + สร้าง metadata + ออกสัญญา issue()
 *   node tools/make-cert-assets.js examples/sample.pdf --subject "John Doe" --uuid <uuid>
 */
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import * as dotenv from "dotenv";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import { ethers } from "ethers";
const { keccak256 } = ethers;    

dotenv.config();
const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const argv = yargs(hideBin(process.argv))
  .usage("$0 <pdf> [options]")
  .demandCommand(1)
  .option("subject", { type: "string", demandOption: true })
  .option("uuid", { type: "string", demandOption: true })
  .help().argv;

const pdfPath = path.resolve(argv._[0]);
const subject = argv.subject;
const uuid = argv.uuid.replace(/-/g, "").toLowerCase();

// ---- Hash PDF (SHA-256 then cast to bytes32 via keccak of bytes) ----
const pdfBytes = fs.readFileSync(pdfPath);
const sha256Bytes = crypto.createHash("sha256").update(pdfBytes).digest(); // Buffer
const sha256Hex   = Buffer.from(sha256Bytes).toString("hex");  
const fileHash = keccak256(sha256Bytes); // => 0x... (bytes32)

// --- แทนที่ฟังก์ชันทั้งก้อน ---
async function uploadToIPFS(data, filename) {
  // 1) ลองใช้ web3.storage ก่อน
  if (process.env.W3S_TOKEN) {
    try {
      const { File, Web3Storage } = require("web3.storage");
      const client = new Web3Storage({ token: process.env.W3S_TOKEN });
      const files = [new File([data], filename)];
      const cid = await client.put(files, { wrapWithDirectory: false });
      return cid;
    } catch (e) {
      console.warn("web3.storage ล้มเหลว, จะลอง Pinata ต่อ =>", e?.message || e);
      // ตกมาลอง Pinata ด้านล่าง ถ้ามี PINATA_JWT
    }
  }

  // 2) ถ้า W3S ใช้ไม่ได้ หรือไม่มี token → ใช้ Pinata (multipart/form-data)
  if (process.env.PINATA_JWT) {
    const form = new FormData();
    // ใช้ Blob จาก Node 18+ ได้เลย
    form.set("file", new Blob([data]), filename);

    const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.PINATA_JWT}` },
      body: form, // ห้ามตั้ง Content-Type เอง ให้ fetch จัดการ boundary
    });

    const out = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(`Pinata upload failed: ${res.status} ${res.statusText} ${JSON.stringify(out)}`);
    }
    // Pinata คืนฟิลด์ IpfsHash เป็น CID
    return out.IpfsHash;
  }

  throw new Error("Set W3S_TOKEN (web3.storage) หรือ PINATA_JWT (Pinata) ใน .env อย่างน้อยหนึ่งค่า");
}


// Upload PDF
const pdfCid = await uploadToIPFS(pdfBytes, path.basename(pdfPath));

// Prepare metadata.json
const metadata = {
  subject,
  uuid,
  pdfCid,
  sha256: sha256Hex
};
const metadataCid = await uploadToIPFS(Buffer.from(JSON.stringify(metadata, null, 2)), "metadata.json");

// ---- Issue on-chain ----
const rpc = process.env.RPC_URL;
const pk = process.env.PRIVATE_KEY;
const addr = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;
if (!rpc || !pk || !addr) throw new Error("RPC_URL/PRIVATE_KEY/NEXT_PUBLIC_CONTRACT_ADDRESS missing in .env");

const provider = new ethers.JsonRpcProvider(rpc);
const wallet = new ethers.Wallet(pk, provider);
const abi = [
  "function issue(bytes32 certId, bytes32 fileHash, string cid) external",
];
const contract = new ethers.Contract(addr, abi, wallet);

// certId = keccak(uuid hex bytes)
const certId = keccak256(Buffer.from(uuid, "hex")); // => 0x... (bytes32)
console.log("CID(pdf) =", pdfCid, "CID(metadata) =", metadataCid);
console.log("fileHash =", fileHash, "certId =", certId);

const tx = await contract.issue(certId, fileHash, metadataCid);
const rec = await tx.wait();
console.log("Issued. Tx:", rec.hash);

// Save output
const outDir = path.join(__dirname, "..", "examples", "output");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, `${uuid}.json`), JSON.stringify({ pdfCid, metadataCid, fileHash, certId, txHash: rec.hash }, null, 2));
console.log("Wrote:", path.join(outDir, `${uuid}.json`));
