# Blockchain Certificate Starter (MVP – 4 Weeks)

Monorepo โครงสตาร์ทพร้อมใช้งาน: **Hardhat + Next.js + Node Tools (CSV Batch / IPFS / QR / Verify)**  
เครือข่ายเป้าหมาย: **Polygon Amoy (Testnet)**

## โครงสร้าง
```
.
├─ contracts/                # Smart contracts (Hardhat)
├─ tools/                    # Node CLI: hash ➜ IPFS ➜ issue, batch-issue-from-csv, embed-qr
├─ apps/web/                 # Next.js (Issue / Verify)
├─ examples/                 # ตัวอย่างไฟล์/CSV/metadata
├─ .env.example              # ตัวอย่างตัวแปรแวดล้อม
├─ package.json              # สคริปต์ท็อปเลเวล
└─ pnpm-workspace.yaml       # (แนะนำ) ใช้ pnpm workspaces
```

## คุณสมบัติหลัก (รุ่น MVP)
- ออกใบประกาศ: อัปโหลด PDF → คำนวณ SHA-256 → อัป IPFS → บันทึกบนเชน (certId, fileHash, cid)
- เพิกถอน: ระบุเหตุผล → บันทึกเหตุผลบนเชน
- ตรวจสอบ: อัปโหลดไฟล์หรือสแกน QR → ตรวจ hash เทียบ on-chain → แสดง Valid / Invalid / Revoked
- ชุดสคริปต์ CLI: `tools/` (ออกชุดจาก CSV, ฝัง QR ลง PDF, แปลง UUID→bytes32 certId)

## เริ่มใช้งาน
### 1) ติดตั้งเครื่องมือ
- Node.js 18+/20+, pnpm (แนะนำ) หรือ npm, Git
- ติดตั้ง dependency:
  ```bash
  pnpm install
  # หรือ npm install (ที่ root + ใน apps/web)
  ```

### 2) ตั้งค่าตัวแปรแวดล้อม
คัดลอก `.env.example` เป็น `.env` แล้วกรอกค่า
- **W3S_TOKEN** หรือ **PINATA_JWT** สำหรับ IPFS
- **PRIVATE_KEY** (กระเป๋า testnet) – ใช้กับ Hardhat
- **RPC_URL** (เช่น Polygon Amoy จาก Alchemy/Infura)
- **NEXT_PUBLIC_CONTRACT_ADDRESS** หลัง deploy

### 3) คอมไพล์/ดีพลอยสัญญา
```bash
pnpm hardhat:compile
pnpm hardhat:deploy:amoy
```
จด `ContractAddress` จากผลลัพธ์ แล้วใส่ใน `.env` (ตัวแปร `NEXT_PUBLIC_CONTRACT_ADDRESS`).

### 4) รันเว็บ (Next.js)
```bash
cd apps/web
pnpm dev
# เปิด http://localhost:3000
```

### 5) สคริปต์ยอดนิยม
- **ออกใบประกาศเดี่ยว** (อัป PDF ➜ IPFS ➜ issue)
  ```bash
  node tools/make-cert-assets.js examples/sample.pdf --subject "John Doe" --uuid 4c8e8c8b-3b6e-4c6a-b3b6-7f5e62aa9b10
  ```
- **ออกชุดจาก CSV**
  ```bash
  node tools/batch-issue-from-csv.js examples/sample.csv
  ```
- **ฝัง QR ลง PDF ที่สร้างแล้ว**
  ```bash
  node tools/embed-qr-pdf.js examples/output/4c8e8c8b-....pdf --url "https://example.com/verify?certId=..."
  ```

## การทดสอบ
- สัญญา: `pnpm hardhat:test`
- ครอบคลุม Event `Issued`, `Revoked` และเงื่อนไขสิทธิ์ `onlyAdmin/onlyIssuer`

## หมายเหตุ
- โปรดอย่าอัปข้อมูลอ่อนไหวลง IPFS; เวอร์ชันนี้เก็บเฉพาะ PDF+เมทาดาต้าแบบไม่ระบุตัวบุคคลเกินจำเป็น
- รุ่น MVP ใช้ whitelist ง่ายๆ ระดับสัญญา (Admin เพิ่ม Issuer ได้)

---

**ขอให้สนุกกับการพัฒนา!** ถ้ามีปัญหา ให้เปิด issue หรือถามในแชตนี้ได้เลย
