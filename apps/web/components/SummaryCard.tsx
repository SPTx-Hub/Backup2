// apps/web/components/SummaryCard.tsx
import React from 'react'

type Props = {
  title?: string
  sha256Hex?: string
  fileHash?: string
  certId?: string
  pdfCid?: string
  metadataCid?: string
  useApiDownload?: boolean
}

const GATEWAY =
  process.env.NEXT_PUBLIC_IPFS_GATEWAY?.replace(/\/+$/, '') ||
  'https://w3s.link/ipfs'

async function downloadFromCid(cid: string, filename = 'Certificate.pdf') {
  const url = `${GATEWAY}/${cid}`
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error(`ดาวน์โหลดไม่ได้ (${res.status})`)
  const blob = await res.blob()

  const a = document.createElement('a')
  const objectUrl = URL.createObjectURL(blob)
  a.href = objectUrl
  a.download = filename   // << บังคับชื่อไฟล์
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}

export default function SummaryCard({
  title = 'สรุปผลการเตรียมข้อมูล',
  sha256Hex,
  fileHash,
  certId,
  pdfCid,
  metadataCid,
  useApiDownload = true,
}: Props) {
  const [downloading, setDownloading] = React.useState(false)

  const openIpfs = (cid?: string) => {
    if (!cid) return
    window.open(`${GATEWAY}/${cid}`, '_blank', 'noopener,noreferrer')
  }

  const handleDownloadPdf = async () => {
    if (!pdfCid) return
    try {
      setDownloading(true)
      await downloadFromCid(pdfCid, 'Certificate.pdf') // << ใช้ชื่อ Certificate
    } catch (e: any) {
      alert(e?.message || 'ดาวน์โหลดไม่สำเร็จ')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <aside className="card">
      <h3>{title}</h3>

      <div className="kv">
        <div>certId</div>
        <div className="mono">{certId || '-'}</div>
      </div>
      <div className="kv">
        <div>fileHash (keccak256)</div>
        <div className="mono">{fileHash || '-'}</div>
      </div>
      <div className="kv">
        <div>sha256 (อ้างอิง)</div>
        <div className="mono">{sha256Hex || '-'}</div>
      </div>

      <div className="kv">
        <div>PDF CID</div>
        <div className="row gap">
          {pdfCid ? <div className="mono">{pdfCid}</div> : <div>-</div>}
        </div>
      </div>

      <div className="row gap wrap" style={{ marginTop: 8 }}>
        {/* เปิดดูบนเกตเวย์ (แท็บใหม่) */}
        <button
          type="button"
          className="btn"
          disabled={!pdfCid}
          onClick={() => openIpfs(pdfCid)}
        >
          เปิด PDF (IPFS)
        </button>

        {/* โหลดไฟล์ทันที ชื่อ Certificate.pdf */}
        <button
          type="button"
          className="btn primary"
          disabled={!pdfCid || downloading}
          onClick={handleDownloadPdf}
          title={pdfCid ? `${GATEWAY}/${pdfCid}` : ''}
        >
          {downloading ? 'กำลังดาวน์โหลด…' : 'ดาวน์โหลด PDF'}
        </button>
      </div>

      <div className="kv" style={{ marginTop: 12 }}>
        <div>Metadata CID</div>
        <div className="row gap">
          {metadataCid ? <div className="mono">{metadataCid}</div> : <div>-</div>}
        </div>
      </div>

      <div className="row gap wrap" style={{ marginTop: 8 }}>
        <button
          type="button"
          className="btn"
          disabled={!metadataCid}
          onClick={() => openIpfs(metadataCid)}
        >
          เปิด Metadata
        </button>
      </div>

      <hr />
      <div className="row gap wrap">
        <a className="btn outline" href={`/verify`} target="_blank" rel="noreferrer">
          ไปที่ /verify
        </a>
      </div>

      <style jsx>{`
        .card { padding: 16px }
        .kv {
          display: grid;
          grid-template-columns: 160px 1fr;
          gap: 8px 12px;
          align-items: center;
          margin: 6px 0;
        }
        .row { display: flex; align-items: center }
        .gap { gap: 8px }
        .wrap { flex-wrap: wrap }
        .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; word-break: break-all }
        .btn { padding: 8px 12px; border-radius: 10px }
        .btn.primary { background: #111827; color: #fff }
        .btn.outline { border: 1px solid #e5e7eb }
      `}</style>
    </aside>
  )
}
