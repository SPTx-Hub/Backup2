import React from 'react'
type Props = {
  isIssuer?: boolean | null;
  canIssue?: boolean;
  allowIssue?: boolean;   // alias ของ canIssue
  busy?: boolean;
  onPrepare: () => void;
  onIssue: () => void;
}
export default function IssueActions({ isIssuer, canIssue, allowIssue, busy, onPrepare, onIssue }: Props) {
  return (
    <div>
      <h3>ดำเนินการ</h3>
      {isIssuer === false && <div className="alert error">กระเป๋านี้ยังไม่ได้รับสิทธิ์ <b>Issuer</b> — ให้แอดมินรัน <code>issuer:add</code> ก่อน</div>}
      <div className="row actions" style={{display:'flex',gap:10,alignItems:'center',marginTop:8}}>
        <button className="btn primary" onClick={onPrepare} disabled={busy}>เตรียมข้อมูล (hash + IPFS)</button>
        <button className="btn success" onClick={onIssue} disabled={!(canIssue ?? allowIssue) || !!busy}>ออกบนเชน (MetaMask)</button>
      </div>
      <p className="muted">ต้องเชื่อมต่อกระเป๋าและมีสิทธิ์ Issuer ก่อน</p>
    </div>
  )
}
