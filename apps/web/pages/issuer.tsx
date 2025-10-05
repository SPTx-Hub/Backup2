// apps/web/pages/issuer.tsx
import Topbar from '@/components/Topbar'
import React, { useMemo, useState } from 'react'
import { BrowserProvider, Contract } from 'ethers'

/** ── Config / ABI ───────────────────────────────────────────────────────── */
const ABI_WRITE = [
  'function issue(bytes32,bytes32,string)',
  'function isIssuer(address) view returns (bool)'
]
const ABI_READ = [
  'function isValid(bytes32,bytes32) view returns (bool)'
]

const EXPLORER_TX = (hash: string) => `https://amoy.polygonscan.com/tx/${hash}`
const GATEWAY = (process.env.NEXT_PUBLIC_IPFS_GATEWAY?.replace(/\/+$/,'') || 'https://ipfs.io/ipfs')
const CONTRACT = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || ''
const CHAIN_ID_AMOY = 80002
const HEX_AMOY = '0x13882'

type Prepared = {
  sha256Hex: string
  fileHash: string       // keccak256(sha256Hex UTF-8)
  pdfCid: string
  metadataCid: string
  certId: string
}

/** ── Utils ──────────────────────────────────────────────────────────────── */
function genUUIDv4(): string {
  const cryptoObj = (typeof globalThis !== 'undefined' ? (globalThis as any).crypto : undefined) as Crypto | undefined
  if (cryptoObj?.randomUUID) return cryptoObj.randomUUID()
  if (cryptoObj?.getRandomValues) {
    const b = new Uint8Array(16); cryptoObj.getRandomValues(b)
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80
    const hex = Array.from(b, n => n.toString(16).padStart(2,'0')).join('')
    return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`
  }
  const r4 = () => Math.floor(Math.random()*0xffff).toString(16).padStart(4,'0')
  const p1=r4()+r4(), p2=r4(), p3='4'+r4().slice(1); const v=parseInt(r4().slice(0,2),16)
  const p4=((v&0x3f)|0x80).toString(16).padStart(2,'0')+r4().slice(2); const p5=r4()+r4()+r4()
  return `${p1}-${p2}-${p3}-${p4}-${p5}`
}

function humanError(e: any) {
  return e?.reason || e?.shortMessage || e?.info?.error?.message || e?.message || String(e)
}

async function ensureAmoy() {
  const eth = (window as any).ethereum
  const provider = new BrowserProvider(eth)
  const net = await provider.getNetwork()
  if (net.chainId !== BigInt(CHAIN_ID_AMOY)) {
    try {
      await eth.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: HEX_AMOY }] })
    } catch {
      throw new Error('กรุณาเปลี่ยนเครือข่ายเป็น Polygon Amoy (80002) บน MetaMask')
    }
  }
  return provider
}

/** ── Page ──────────────────────────────────────────────────────────────── */
export default function IssuerPage() {
  const [file, setFile] = useState<File | null>(null)
  const [subject, setSubject] = useState('')
  const [uuid, setUuid] = useState('')
  const [prepared, setPrepared] = useState<Prepared | null>(null)

  const [busyPrepare, setBusyPrepare] = useState(false)
  const [busyIssue, setBusyIssue] = useState(false)

  const [statusMsg, setStatusMsg] = useState('')       // ข้อความสถานะสั้น ๆ
  const [actionLog, setActionLog] = useState<string[]>([]) // Log ด้านล่าง

  const canPrepare = useMemo(() => !!file && !!uuid && !!subject, [file, uuid, subject])
  const canIssue   = useMemo(() => !!prepared, [prepared])

  function log(line: string) {
    setActionLog(prev => [line, ...prev].slice(0, 80))
  }

  /** เตรียมข้อมูล (hash+IPFS) — UI เดิมเรียบ ๆ */
  async function onPrepare() {
    if (!file) return
    setBusyPrepare(true); setStatusMsg('กำลังเตรียมข้อมูล…'); setPrepared(null); setActionLog([])
    try {
      const form = new FormData()
      form.append('pdf', file)
      form.append('subject', subject) // เป็นแค่ข้อความช่วยจำ
      form.append('uuid', uuid)

      const res = await fetch('/api/prepare-issue', { method: 'POST', body: form })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j?.error || `prepare-issue failed: ${res.status}`)
      }
      const j: Prepared = await res.json()
      setPrepared(j)
      setStatusMsg('เตรียมข้อมูลสำเร็จ ✓')
      log(`เตรียมข้อมูลสำเร็จ: certId=${j.certId.slice(0,10)}…`)
    } catch (e: any) {
      setStatusMsg('เตรียมข้อมูลล้มเหลว')
      log(`❌ ${humanError(e)}`)
    } finally {
      setBusyPrepare(false)
    }
  }

  /** ออกเอกสาร (MetaMask) — คง logic กันผิดพลาด แต่ UI เดิม */
  async function onIssue() {
    if (!prepared) return
    setBusyIssue(true); setStatusMsg('กำลังออกเอกสาร…')
    try {
      if (!CONTRACT) throw new Error('ยังไม่ได้ตั้งค่า NEXT_PUBLIC_CONTRACT_ADDRESS')
      if (!(window as any).ethereum) throw new Error('ไม่พบ MetaMask')

      // 1) อยู่ Amoy แน่ ๆ
      const provider = await ensureAmoy()
      const signer = await provider.getSigner()

      // 2) มีโค้ดจริงบน chain นี้
      const code = await provider.getCode(CONTRACT)
      if (code === '0x') throw new Error('ที่อยู่สัญญาไม่ถูกต้องบนเครือข่ายนี้')

      // 3) ถ้ามี isIssuer ให้เช็คสิทธิ์
      try {
        const cWrite = new Contract(CONTRACT, ABI_WRITE, signer)
        const me = await signer.getAddress()
        const ok: boolean = await cWrite.isIssuer(me)
        if (!ok) throw new Error('ที่อยู่นี้ไม่มีสิทธิ์ Issuer')
      } catch { /* ไม่มีเมทอดก็ข้าม */ }

      // 4) ถ้ามี isValid ให้เช็คว่าถูกออกไปก่อนหน้านี้หรือยัง
      try {
        const read = new Contract(CONTRACT, ABI_READ, provider)
        const already: boolean = await read.isValid(prepared.certId, prepared.fileHash)
        if (already) {
          setStatusMsg('รายการนี้ถูกออกแล้ว (isValid = true)')
          log('⚠️ isValid(certId,fileHash) = true -> ไม่ส่งธุรกรรมซ้ำ')
          setBusyIssue(false)
          return
        }
      } catch {}

      // 5) simulate ก่อน เพื่อเอาเหตุผล revert ที่อ่านได้
      const c = new Contract(CONTRACT, ABI_WRITE, signer)
      try {
        await c.issue.staticCall(prepared.certId, prepared.fileHash, prepared.pdfCid)
      } catch (e: any) {
        throw new Error('staticCall: ' + humanError(e))
      }

      // 6) ประเมินแก๊ส (+20%)
      const txReq = await c.issue.populateTransaction(prepared.certId, prepared.fileHash, prepared.pdfCid)
      txReq.from = await signer.getAddress()
      let gasLimit: bigint | undefined
      try {
        const est = await provider.estimateGas(txReq as any)
        gasLimit = (est * 120n) / 100n
      } catch (e:any) {
        log('คำเตือน: estimateGas ไม่ผ่าน (' + humanError(e) + ') → ให้ ethers ใส่เอง')
      }

      // 7) ส่งจริง
      const tx = await c.issue(prepared.certId, prepared.fileHash, prepared.pdfCid, gasLimit ? { gasLimit } : {})
      log(`ส่งธุรกรรมแล้ว: ${tx.hash}`)
      setStatusMsg('กำลังรอยืนยันธุรกรรม…')
      await tx.wait()
      setStatusMsg('ออกเอกสารสำเร็จ ✓')
      log(`✅ mined: ${tx.hash}`)
      log(`ดูธุรกรรม: ${EXPLORER_TX(tx.hash)}`)
    } catch (e: any) {
      setStatusMsg('ออกเอกสารล้มเหลว')
      log(`❌ ${humanError(e)}`)
    } finally {
      setBusyIssue(false)
    }
  }

  const pdfUrl  = prepared ? `${GATEWAY}/${prepared.pdfCid}` : ''
  const metaUrl = prepared ? `${GATEWAY}/${prepared.metadataCid}` : ''

  return (
    <>
      <Topbar />
      <main className="container">
        <section className="card" style={{ maxWidth: 980, margin: '0 auto' }}>
          <h1>ออกใบประกาศใหม่ (Issuer)</h1>

          <div className="grid">
            {/* ─ Left: ฟอร์ม (UI เดิม) ─ */}
            <div className="col">
              <div className="field">
                <span>อัปโหลดไฟล์ PDF</span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
                {file && (
                  <div className="muted" style={{marginTop: 6}}>
                    เลือกไฟล์แล้ว: {file.name} ({(file.size/1024/1024).toFixed(2)} MB)
                  </div>
                )}
              </div>

              <div className="field">
                <span>Subject</span>
                <input
                  placeholder="ข้อความช่วยจำ เช่น รุ่น/รายการอบรม (ไม่กระทบการตรวจสอบ)"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              <div className="field">
                <span>UUID v4</span>
                <div style={{display:'flex', gap: 8}}>
                  <input
                    placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                    value={uuid}
                    onChange={(e) => setUuid(e.target.value)}
                    style={{flex: 1}}
                  />
                  <button className="btn" type="button" onClick={()=>setUuid(genUUIDv4())}>
                    Generate
                  </button>
                </div>
              </div>

              <div style={{display:'flex', gap: 8, marginTop: 10}}>
                <button className="btn" onClick={onPrepare} disabled={!canPrepare || busyPrepare}>
                  {busyPrepare ? 'กำลังเตรียมข้อมูล…' : 'เตรียมข้อมูล (hash + IPFS)'}
                </button>
                <button className="btn" onClick={onIssue} disabled={!canIssue || busyIssue}>
                  {busyIssue ? 'กำลังออกเอกสาร…' : 'ออกเอกสาร (MetaMask)'}
                </button>
              </div>

              {!!statusMsg && (
                <div className="alert" style={{marginTop: 12}}>{statusMsg}</div>
              )}
            </div>

            {/* ─ Right: สรุปผล (UI เดิม เรียบ/กระชับ) ─ */}
            <div className="col">
              <div className="card" style={{background:'#fafafa'}}>
                <h3>สรุปผลการเตรียมข้อมูล</h3>
                {!prepared ? (
                  <p className="muted">ยังไม่มีข้อมูล — อัปโหลด PDF แล้วกด “เตรียมข้อมูล”</p>
                ) : (
                  <>
                    <div className="field"><span>certId</span>
                      <code>{prepared.certId}</code>
                    </div>
                    <div className="field"><span>fileHash (keccak256)</span>
                      <code>{prepared.fileHash}</code>
                    </div>
                    <div className="field"><span>sha256</span>
                      <code>{prepared.sha256Hex}</code>
                    </div>

                    <div className="field">
                      <span>PDF CID</span>
                      <code>{prepared.pdfCid}</code>
                      <div style={{marginTop:8, display:'flex', gap:8, flexWrap:'wrap'}}>
                        <a className="btn" href={pdfUrl} target="_blank" rel="noreferrer">เปิด PDF (IPFS)</a>
                        <a className="btn" href={pdfUrl} download="Certificate.pdf">ดาวน์โหลด PDF</a>
                      </div>
                    </div>

                    <div className="field">
                      <span>Metadata CID</span>
                      <code>{prepared.metadataCid}</code>
                      <div style={{marginTop:8}}>
                        <a className="btn" href={metaUrl} target="_blank" rel="noreferrer">เปิด Metadata</a>
                      </div>
                    </div>

                    <div className="field">
                      <span>ตรวจความถูกต้อง</span>
                      <a className="btn" href={`/verify?certId=${encodeURIComponent(prepared.certId)}`}>
                        ไปที่ /verify
                      </a>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ─ Log ด้านล่าง (แบบเดิม) ─ */}
          <div className="card" style={{marginTop:16}}>
            <h3>สถานะ/ข้อความระบบ</h3>
            {actionLog.length === 0 ? (
              <p className="muted">ยังไม่มีข้อความ</p>
            ) : (
              <ul style={{margin:0, paddingLeft:18}}>
                {actionLog.map((line, idx) => {
                  const isExplorer = line.startsWith('ดูธุรกรรม: ')
                  const href = isExplorer ? line.replace('ดูธุรกรรม: ','') : ''
                  return (
                    <li key={idx}>
                      {isExplorer ? <a href={href} target="_blank" rel="noreferrer">{line}</a> : line}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <p className="muted" style={{marginTop:8}}>
            * ใช้ UUID ใหม่ทุกครั้งเพื่อเลี่ยงการออกซ้ำ และตรวจให้แน่ใจว่าเครือข่าย MetaMask อยู่บน Polygon Amoy
          </p>
        </section>
      </main>
    </>
  )
}
