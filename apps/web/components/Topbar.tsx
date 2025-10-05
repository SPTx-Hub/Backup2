// apps/web/components/Topbar.tsx
import Link from 'next/link'
import Image from 'next/image'
import React from 'react'
import { BrowserProvider } from 'ethers'

type Props = {
  // เผื่อในอนาคตอยากส่ง callback ออกไป
  onConnect?: (account: string) => void
  onDisconnect?: () => void
}

function short(addr: string, n = 4) {
  if (!addr) return ''
  return `${addr.slice(0, 2 + n)}…${addr.slice(-n)}`
}

export default function Topbar({ onConnect, onDisconnect }: Props) {
  const [account, setAccount] = React.useState<string>('')
  const [connecting, setConnecting] = React.useState(false)

  // ไม่ auto-connect: แค่เช็คค่า selectedAddress เฉย ๆ (ไม่เด้ง metamask)
  React.useEffect(() => {
    const eth = (window as any).ethereum
    if (eth?.selectedAddress) setAccount(eth.selectedAddress)

    const onAccounts = (accs: string[]) => {
      const a = accs && accs[0] ? accs[0] : ''
      setAccount(a)
      if (a) onConnect?.(a)
      else onDisconnect?.()
    }
    const onChain = () => {
      // เปลี่ยนเครือข่าย: อัปเดต selectedAddress ใหม่
      const a = eth?.selectedAddress || ''
      setAccount(a)
    }

    eth?.on?.('accountsChanged', onAccounts)
    eth?.on?.('chainChanged', onChain)
    return () => {
      eth?.removeListener?.('accountsChanged', onAccounts)
      eth?.removeListener?.('chainChanged', onChain)
    }
  }, [onConnect, onDisconnect])

  async function connect() {
    try {
      setConnecting(true)
      const eth = (window as any).ethereum
      if (!eth) throw new Error('ไม่พบกระเป๋า EVM (เช่น MetaMask)')

      // จะเด้งตอนนี้เท่านั้น
      const accounts: string[] = await eth.request({ method: 'eth_requestAccounts' })
      const a = accounts?.[0] || ''
      setAccount(a)
      onConnect?.(a)

      // (ออปชัน) เตรียม provider ไว้ใช้ต่อ
      // const provider = new BrowserProvider(eth)
      // const signer = await provider.getSigner()
      // console.log('connected as', await signer.getAddress())
    } catch (e) {
      console.warn(e)
    } finally {
      setConnecting(false)
    }
  }

  async function disconnect() {
    try {
      const eth = (window as any).ethereum
      // บางกระเป๋ารองรับการ revoke (MetaMask บางเวอร์ชันอาจไม่รองรับ)
      if (eth?.request) {
        try {
          await eth.request({
            method: 'wallet_revokePermissions',
            params: [{ eth_accounts: {} }],
          })
        } catch {
          // เงียบ ๆ ถ้าไม่รองรับ
        }
      }
    } finally {
      setAccount('')
      onDisconnect?.()
    }
  }

  const contract = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || ''

  return (
    <header className="topbar-ui">
      <div className="container inner" style={{display:'flex',alignItems:'center',gap:16}}>
        <div className="brand" style={{display:'flex',alignItems:'center',gap:10}}>
          <Link href="/">
            <Image src="/logo-64.png" alt="Logo" width={28} height={28} priority />
          </Link>
          <Link href="/" className="brand-name">Blockchain Certificate</Link>
        </div>

        {/* เมนูทางขวา */}
        <nav className="menu" style={{marginLeft:'auto', display:'flex', gap:18, alignItems:'center'}}>
          <Link href="/">Home</Link>
          <Link href="/issuer">Issuer</Link>
          <Link href="/verify">Verify</Link>
          <Link href="/revoke">Revoke</Link>

          {/* ปุ่ม Connect / Disconnect */}
          {account ? (
            <div style={{display:'flex',alignItems:'center',gap:8}}>
              <span className="muted">บัญชี: {short(account, 4)}</span>
              <button className="btn outline" onClick={disconnect}>Disconnect</button>
            </div>
          ) : (
            <button
              className="btn primary"
              onClick={connect}
              disabled={connecting}
              aria-busy={connecting}
            >
              {connecting ? 'Connecting…' : 'Connect Wallet'}
            </button>
          )}
        </nav>
      </div>

      {/* แสดงสัญญา (เรียงชิดขวาเหมือนเดิม) */}
      {contract && (
        <div className="container" style={{marginTop:6}}>
          <small className="muted">
            {/* สัญญา: <code>{short(contract, 6)}</code> */}
          </small>
        </div>
      )}
    </header>
  )
}
