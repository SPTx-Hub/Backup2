// apps/web/pages/revoke.tsx
import React from 'react'
import Head from 'next/head'
import Topbar from '@/components/Topbar'
import { BrowserProvider, Contract } from 'ethers'

const ABI = [
  'function revoke(bytes32 certId) external',
  'function isIssuer(address) view returns (bool)',
]

const CONTRACT = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || ''

function isBytes32Hex(s: string) {
  return /^0x[0-9a-fA-F]{64}$/.test(s?.trim())
}

function explorerTxUrl(tx: string) {
  // Polygon Amoy explorer
  return `https://amoy.polygonscan.com/tx/${tx}`
}

function humanizeEthersError(e: any): string {
  const m =
    e?.shortMessage ||
    e?.info?.error?.message ||
    e?.message ||
    String(e)
  return m.replace(/execution reverted:?/i, '').trim()
}

export default function RevokePage() {
  const [certId, setCertId] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState('')
  const [ok, setOk] = React.useState('')
  const [txHash, setTxHash] = React.useState('')

  async function onRevoke() {
    setError('')
    setOk('')
    setTxHash('')

    const cid = certId.trim()
    if (!isBytes32Hex(cid)) {
      setError('รูปแบบ certId ต้องเป็น 0x ตามด้วย 64 ตัวอักษรฐานสิบหก (bytes32)')
      return
    }
    if (!CONTRACT) {
      setError('ยังไม่ได้ตั้งค่า NEXT_PUBLIC_CONTRACT_ADDRESS')
      return
    }
    const eth = (window as any).ethereum
    if (!eth) {
      setError('ไม่พบกระเป๋า EVM (เช่น MetaMask)')
      return
    }

    try {
      setBusy(true)

      // เชื่อมต่อกระเป๋า "เมื่อกดปุ่ม" เท่านั้น
      const accounts: string[] = await eth.request({ method: 'eth_requestAccounts' })
      const from = accounts?.[0]
      if (!from) throw new Error('ไม่พบบัญชีในกระเป๋า')

      const provider = new BrowserProvider(eth)
      const signer   = await provider.getSigner()
      const c        = new Contract(CONTRACT, ABI, signer)

      // 1) เช็คสิทธิ์ผู้ออกเอกสาร
      const issuer = await c.isIssuer(await signer.getAddress())
      if (!issuer) {
        setError('บัญชีนี้ไม่มีสิทธิ์เป็นผู้ออกเอกสาร (Issuer)')
        return
      }

      // 2) ลอง call แบบ static ก่อน (ถ้าจะ revert จะ throw พร้อมเหตุผล)
      try {
        await c.revoke.staticCall(cid)
      } catch (e: any) {
        setError('ธุรกรรมจะไม่สำเร็จ: ' + humanizeEthersError(e))
        return
      }

      // 3) ประเมินแก๊ส เผื่อ 20%
      let gasLimit: bigint | undefined
      try {
        const txReq = await c.revoke.populateTransaction(cid)
        ;(txReq as any).from = from
        const est = await provider.estimateGas(txReq as any)
        gasLimit = (est * 120n) / 100n
      } catch {
        // ปล่อยให้ ethers ใส่เองได้
      }

      // 4) ส่งธุรกรรมจริง
      const tx = await c.revoke(cid, gasLimit ? { gasLimit } : {})
      setTxHash(tx.hash)
      await tx.wait()
      setOk('เพิกถอนสำเร็จ')
    } catch (e: any) {
      setError(humanizeEthersError(e) || 'ไม่สามารถเพิกถอนได้')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Head><title>Revoke Certificate</title></Head>
      <Topbar />

      <main className="wrap">
        <section className="container">
          <h1>เพิกถอนประกาศ (Revoke)</h1>
          <p className="muted">ใส่ <code>certId</code> ที่ต้องการเพิกถอน แล้วกดยืนยันธุรกรรม</p>

          <div className="card" style={{ padding: 16 }}>
            <label>certId (bytes32)</label>
            <input
              className="input"
              placeholder="0x… (64 hex)"
              value={certId}
              onChange={(e) => setCertId(e.target.value)}
              spellCheck={false}
            />

            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="btn primary" onClick={onRevoke} disabled={busy}>
                {busy ? 'กำลังเพิกถอน…' : 'Revoke'}
              </button>
            </div>

            {error && (
              <div className="alert error" style={{ marginTop: 12 }}>
                ❌ {error}
              </div>
            )}

            {ok && (
              <div className="alert ok" style={{ marginTop: 12 }}>
                ✅ {ok}{' '}
                {txHash && (
                  <a className="link" target="_blank" rel="noreferrer" href={explorerTxUrl(txHash)}>
                    ดูธุรกรรมบน Explorer
                  </a>
                )}
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  )
}
