import React from 'react'
type Props = {
  rpcUrl: string; contract: string; certId: string;
  onRpcUrl?: (v: string) => void; onContract?: (v: string) => void; onCertId?: (v: string) => void;
  setRpcUrl?: (v: string) => void; setContract?: (v: string) => void; setCertId?: (v: string) => void; // alias
  onVerify: () => void; verifying?: boolean
}
export default function VerifyForm({ rpcUrl, contract, certId, onRpcUrl, onContract, onCertId, setRpcUrl, setContract, setCertId, onVerify, verifying }: Props) {
  return (
    <div>
      <h3>ข้อมูลสำหรับตรวจสอบ</h3>
      <div className="fieldRow"><label>RPC URL</label><input value={rpcUrl} onChange={(e) => (onRpcUrl ?? setRpcUrl)?.(e.target.value)} placeholder="https://rpc-amoy.polygon.technology" /></div>
      <div className="fieldRow"><label>Contract Address</label><input value={contract} onChange={(e) => (onContract ?? setContract)?.(e.target.value)} placeholder="0x..." /></div>
      <div className="fieldRow"><label>certId (bytes32)</label><input value={certId} onChange={(e) => (onCertId ?? setCertId)?.(e.target.value)} placeholder="0x + 64 hex" /></div>
      <div className="row actions" style={{display:'flex', gap:10, alignItems:'center'}}><button className="btn primary" onClick={onVerify} disabled={verifying}>{verifying ? 'กำลังตรวจสอบ...' : 'ตรวจสอบ'}</button></div>
    </div>
  )
}
