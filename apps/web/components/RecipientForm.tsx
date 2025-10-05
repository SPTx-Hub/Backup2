import React from 'react'
type Props = {
  subject: string;
  uuid: string;
  onSubject?: (v: string) => void;   // เดิม
  onUuid?: (v: string) => void;      // เดิม
  onGen?: () => void;                // เดิม
  setSubject?: (v: string) => void;  // alias รองรับหน้าเดิม
  setUuid?: (v: string) => void;     // alias รองรับหน้าเดิม
  onGenerateUuid?: () => void;       // alias รองรับหน้าเดิม
}
export default function RecipientForm({ subject, uuid, onSubject, onUuid, onGen, setSubject, setUuid, onGenerateUuid }: Props) {
  return (
    <div>
      <h3>รายละเอียดผู้รับ</h3>
      <div className="fieldRow"><label>Subject</label><input value={subject} onChange={(e) => (onSubject ?? setSubject)?.(e.target.value)} placeholder="เช่น John Doe" /></div>
      <div className="fieldRow">
        <label>UUID v4</label>
        <div className="row" style={{display:'flex',gap:10,alignItems:'center'}}>
          <input value={uuid} onChange={(e) => (onUuid ?? setUuid)?.(e.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
          <button className="btn" type="button" onClick={(onGen ?? onGenerateUuid)}>Generate</button>
        </div>
      </div>
      <style jsx>{`.fieldRow{margin:10px 0}label{display:block;font-size:13px;color:var(--muted);margin-bottom:6px}`}</style>
    </div>
  )
}
