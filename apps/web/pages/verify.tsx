import Topbar from '@/components/Topbar'
import React, { useMemo, useState } from 'react'
import { Contract, JsonRpcProvider, keccak256, toUtf8Bytes } from 'ethers'

const ABI = [
  'function isValid(bytes32,bytes32) view returns (bool)',
  // ถ้าสัญญามีฟังก์ชันนี้ จะโชว์ผลเพิกถอนให้อัตโนมัติ
  'function revoked(bytes32) view returns (bool)'
]

async function sha256HexOf(file: File): Promise<string> {
  const buf = await file.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', buf)
  const b = Array.from(new Uint8Array(digest))
  return b.map(x => x.toString(16).padStart(2, '0')).join('')
}

export default function VerifyPage() {
  const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || ''
  const contractAddr = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || ''

  const [certId, setCertId] = useState('')
  const [file, setFile] = useState<File | null>(null)

  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState('')

  // ผลลัพธ์
  const [sha256Hex, setSha256Hex] = useState('')
  const [fileHash, setFileHash] = useState('') // keccak256(sha256Hex UTF-8)
  const [valid, setValid] = useState<boolean | null>(null)
  const [revoked, setRevoked] = useState<boolean | null>(null)

  const canVerify = useMemo(() => !!rpcUrl && !!contractAddr && !!certId && !!file, [rpcUrl, contractAddr, certId, file])

  async function onVerify() {
    if (!file) return
    setVerifying(true)
    setError('')
    setValid(null)
    setRevoked(null)
    setSha256Hex('')
    setFileHash('')

    try {
      // 1) คำนวณแฮชเหมือนฝั่งออกเอกสาร: sha256 → keccak256
      const s = await sha256HexOf(file)
      const k = keccak256(toUtf8Bytes(s)) // ล็อกสูตร: keccak256 บน sha256Hex (UTF-8)
      setSha256Hex(s)
      setFileHash(k)

      // 2) query สัญญา
      const provider = new JsonRpcProvider(rpcUrl)
      const c = new Contract(contractAddr, ABI, provider)

      let isValid = false
      try {
        isValid = await c.isValid(certId, k)
        setValid(isValid)
      } catch (e: any) {
        throw new Error(e?.message || 'เรียก isValid ไม่สำเร็จ')
      }

      // 3) (ตัวเลือก) ดูสถานะเพิกถอน ถ้าสัญญามีเมทอด revoked
      try {
        const r: boolean = await c.revoked(certId)
        setRevoked(r)
      } catch {
        // ถ้าไม่มีเมทอดนี้จะเงียบ ๆ
      }
    } catch (e: any) {
      setError(e?.message || String(e))
      console.error(e)
    } finally {
      setVerifying(false)
    }
  }

  return (
    <>
      <Topbar />
      <main className="container">
        <section className="card" style={{ maxWidth: 980, margin: '0 auto' }}>
          <h1>ตรวจสอบใบประกาศ (Verify)</h1>
          <p className="muted">อัปโหลด PDF + ใส่ <code>certId</code> เพื่อเช็คความถูกต้อง และดูสถานะเพิกถอน (ถ้ามี)</p>

          <div className="grid">
            <div className="col">
              <div className="field">
                <span>RPC URL</span>
                <input value={rpcUrl} readOnly />
              </div>
              <div className="field">
                <span>Contract Address</span>
                <input value={contractAddr} readOnly />
              </div>
              <div className="field">
                <span>certId (bytes32)</span>
                <input
                  placeholder="0x + 64 hex"
                  value={certId}
                  onChange={(e) => setCertId(e.target.value.trim())}
                />
              </div>
              <div className="field">
                <span>อัปโหลดไฟล์ PDF</span>
                <input type="file" accept="application/pdf" onChange={(e)=>setFile(e.target.files?.[0]||null)} />
                {file && <div className="muted" style={{marginTop:6}}>ไฟล์: {file.name}</div>}
              </div>

              <button className="btn" onClick={onVerify} disabled={!canVerify || verifying}>
                {verifying ? 'กำลังตรวจสอบ…' : 'ตรวจสอบ'}
              </button>

              {error && <div className="alert error" style={{marginTop:12}}>❌ {error}</div>}
            </div>

            <div className="col">
              <div className="card" style={{background:'#fafafa'}}>
                <h3>ผลการตรวจสอบ</h3>

                {valid === null && revoked === null ? (
                  <p className="muted">ยังไม่มีผลลัพธ์ — กด “ตรวจสอบ”</p>
                ) : (
                  <>
                    <div className="field">
                      <span>sha256</span>
                      <code>{sha256Hex || '-'}</code>
                    </div>
                    <div className="field">
                      <span>fileHash (keccak256)</span>
                      <code>{fileHash || '-'}</code>
                    </div>

                    <div className="field">
                      <span>ผลตรวจสอบ</span>
                      {valid ? (
                        <div className="alert" style={{background:'#e9fff0', border:'1px solid #bde5c8'}}>
                          ✅ ถูกต้อง: fileHash ตรงและยังไม่ถูกเพิกถอน
                        </div>
                      ) : (
                        <div className="alert error">
                          ❌ ไม่ถูกต้อง: ไม่พบการออกหรือแฮชไม่ตรง
                        </div>
                      )}
                    </div>

                    {revoked !== null && (
                      <div className="field">
                        <span>สถานะการเพิกถอน</span>
                        {revoked ? (
                          <div className="alert error">⚠️ รายการนี้ถูกเพิกถอนแล้ว</div>
                        ) : (
                          <div className="alert" style={{background:'#eef6ff', border:'1px solid #cfe1ff'}}>
                            ยังไม่ถูกเพิกถอน
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
