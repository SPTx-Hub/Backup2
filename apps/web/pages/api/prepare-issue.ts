// apps/web/pages/api/prepare-issue.ts
import type { NextApiRequest, NextApiResponse } from 'next'
import formidable from 'formidable'
import fs from 'fs/promises'
import crypto from 'crypto'
import QRCode from 'qrcode'
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'
import { keccak256, toUtf8Bytes } from 'ethers'

export const config = { api: { bodyParser: false } }

type Prepared = {
  sha256Hex: string
  fileHash: string
  pdfCid: string
  metadataCid: string
  certId: string
  qrEmbedded: boolean
}

function baseUrl(req: NextApiRequest) {
  const env = process.env.PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_BASE_URL
  if (env) return env.replace(/\/$/, '')
  const proto = (req.headers['x-forwarded-proto'] as string) || 'http'
  const host = req.headers.host
  return `${proto}://${host}`
}

// ---- Buffer -> ArrayBuffer helper ----
function asArrayBuffer(buf: Buffer): ArrayBuffer {
  const u8 = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
  return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer
}

// ---- IPFS: web3.storage ----
async function uploadToWeb3Storage(data: Buffer, filename: string, token: string) {
  const { Web3Storage } = await import('web3.storage')
  const client = new Web3Storage({ token })
  const file = new File([asArrayBuffer(data)], filename, {
    type: filename.endsWith('.json') ? 'application/json' : 'application/pdf',
  })
  const cid = await client.put([file], { wrapWithDirectory: false })
  return cid
}

// ---- IPFS: Pinata (fallback) ----
async function uploadToPinata(data: Buffer, filename: string, jwt: string) {
  const endpoint = 'https://api.pinata.cloud/pinning/pinFileToIPFS'
  const form = new FormData()
  form.append(
    'file',
    new Blob([asArrayBuffer(data)], {
      type: filename.endsWith('.json') ? 'application/json' : 'application/pdf',
    }),
    filename
  )
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${jwt}` },
    body: form as any,
  })
  if (!res.ok) throw new Error(`Pinata error ${res.status}`)
  const j = await res.json()
  const cid = j?.IpfsHash || j?.cid || j?.hash
  if (!cid) throw new Error('Pinata no CID in response')
  return cid
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    // 1) รับไฟล์
    const form = formidable({ multiples: false })
    const { fields, files } = await new Promise<{ fields: any; files: any }>((resolve, reject) => {
      form.parse(req, (err, flds, fls) => (err ? reject(err) : resolve({ fields: flds, files: fls })))
    })
    const subject = String(fields.subject || '')
    const uuid = String(fields.uuid || '')
    const pdfFile = files.pdf
    if (!pdfFile) return res.status(400).json({ error: 'Missing PDF file' })
    const path = Array.isArray(pdfFile) ? pdfFile[0].filepath : pdfFile.filepath
    const inputPdf = await fs.readFile(path)

    // 2) สร้าง certId (ล็อก keccak256)
    const certId = keccak256(toUtf8Bytes(uuid.trim().toLowerCase()))

    // 3) ทำ QR (ลิงก์ /verify?certId=...)
    const verifyUrl = `${baseUrl(req)}/verify?certId=${encodeURIComponent(certId)}`
    const dataUrl = await QRCode.toDataURL(verifyUrl, { margin: 0, width: 256 })
    const b64 = dataUrl.split(',')[1]
    const pngBytes = Buffer.from(b64, 'base64')

    // 4) ฝัง QR + ข้อความลงหน้าแรก PDF
    const pdfDoc = await PDFDocument.load(inputPdf)
    const firstPage = pdfDoc.getPage(0)
    const pngImage = await pdfDoc.embedPng(pngBytes)
    const size = 128
    const margin = 24
    const { width, height } = firstPage.getSize()
    firstPage.drawImage(pngImage, { x: width - size - margin, y: margin, width: size, height: size })
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
    firstPage.drawText('Verify:', { x: width - size - margin, y: margin + size + 6, size: 9, font, color: rgb(0, 0, 0) })
    firstPage.drawText(`/verify?certId=${certId.slice(0, 10)}…`, { x: width - size - margin, y: margin + size - 8, size: 8, font, color: rgb(0, 0, 0) })
    const outputPdf = Buffer.from(await pdfDoc.save())

    // 5) คำนวณแฮช (ล็อกใช้ keccak256 จากไฟล์ที่ฝังแล้ว)
    const sha256Hex = crypto.createHash('sha256').update(outputPdf).digest('hex') // แสดงไว้เป็นข้อมูลอ้างอิง
    const fileHash = keccak256(new Uint8Array(outputPdf)) // ✅ สูตรจริงที่ใช้ตรวจ

    // 6) metadata
    const metadata = {
      subject,
      uuid,
      certId,
      sha256Hex,
      fileHash,
      verifyUrl,
      createdAt: new Date().toISOString(),
      qrEmbedded: true,
    }
    const metadataBytes = Buffer.from(JSON.stringify(metadata), 'utf8')

    // 7) อัปโหลด IPFS (web3.storage → fallback Pinata)
    const w3s = process.env.W3S_TOKEN
    const pinata = process.env.PINATA_JWT
    if (!w3s && !pinata) return res.status(400).json({ error: 'No IPFS provider available. กรุณาตั้ง W3S_TOKEN หรือ PINATA_JWT ใน .env' })

    let pdfCid = ''
    let metadataCid = ''
    let lastErr: any = null
    if (w3s) {
      try { pdfCid = await uploadToWeb3Storage(outputPdf, 'document.pdf', w3s) } catch (e: any) { lastErr = e }
      try { metadataCid = await uploadToWeb3Storage(metadataBytes, 'metadata.json', w3s) } catch (e: any) { lastErr = e }
    }
    if ((!pdfCid || !metadataCid) && pinata) {
      try { pdfCid = pdfCid || await uploadToPinata(outputPdf, 'document.pdf', pinata) } catch (e: any) { lastErr = e }
      try { metadataCid = metadataCid || await uploadToPinata(metadataBytes, 'metadata.json', pinata) } catch (e: any) { lastErr = e }
    }
    if (!pdfCid || !metadataCid) return res.status(500).json({ error: lastErr?.message || 'อัปโหลด IPFS ไม่สำเร็จ' })

    const out: Prepared = { sha256Hex, fileHash, pdfCid, metadataCid, certId, qrEmbedded: true }
    return res.status(200).json(out)
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || 'unexpected error' })
  }
}
