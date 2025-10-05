import React from 'react'
type Props = { sha256Hex?: string; fileHash?: string; valid?: boolean | null; revoked?: boolean | null; error?: string }
export default function VerifyResultCard({ sha256Hex, fileHash, valid, revoked, error }: Props) {
  const badge = (text: string, type: 'ok' | 'no' | 'warn') => (<span className={`badge ${type}`}>{text}</span>)
  return (
    <aside className="card side">
      <h3>ผลการตรวจสอบ</h3>
      {!!error && <div className="alert error">❌ {error}</div>}
      {!sha256Hex && !fileHash && !error && <p className="muted">อัปโหลด PDF และกรอกข้อมูลให้ครบ จากนั้นกด “ตรวจสอบ”</p>}
      {(sha256Hex || fileHash) && (<div className="kv">
        {sha256Hex && (<div><span className="k">sha256Hex</span><span className="v mono">{sha256Hex}</span></div>)}
        {fileHash && (<div><span className="k">fileHash</span><span className="v mono">{fileHash}</span></div>)}
        {(valid !== undefined && valid !== null) && (<div><span className="k">valid</span><span className="v">{valid ? badge('VALID','ok') : badge('NOT VALID','no')}</span></div>)}
        {(revoked !== undefined && revoked !== null) && (<div><span className="k">revoked</span><span className="v">{revoked ? badge('REVOKED','warn') : badge('NOT REVOKED','ok')}</span></div>)}
      </div>)}
      <style jsx>{`.side{position:sticky;top:76px;height:fit-content}.kv{display:grid;gap:10px;margin-top:8px}.kv>div{display:grid;grid-template-columns:120px 1fr;gap:8px;align-items:center}.k{color:var(--muted);font-size:13px}.mono{font-family:ui-monospace,Menlo,monospace;word-break:break-all}.alert{margin-top:10px;border-radius:12px;padding:10px 12px;border:1px solid var(--border);background:#fff}.alert.error{border-color:#fecaca;background:#fff1f2}.badge{padding:4px 8px;border-radius:999px;font-weight:700;font-size:12px;border:1px solid var(--border);background:#fff}.badge.ok{background:rgba(16,185,129,.12);border-color:rgba(16,185,129,.35)}.badge.no{background:rgba(239,68,68,.12);border-color:rgba(239,68,68,.35)}.badge.warn{background:rgba(245,158,11,.12);border-color:rgba(245,158,11,.35)}`}</style>
    </aside>
  )
}
