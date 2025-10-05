import Topbar from '@/components/Topbar'
import Link from 'next/link'
import Image from 'next/image'

export default function Home() {
  return (
    <>
      <Topbar />

      <main className="container">
        <section className="hero">
          {/* โลโก้ใหญ่สำหรับหน้า Home */}
          <Image
            src="/logo-128.png"      // ใส่ไฟล์โลโก้ใหญ่ไว้ใน public/ เช่น logo-128.png หรือ logo-256.png
            width={128}
            height={128}
            alt="Logo"
            className="logo"
            priority
          />
          <h1 className="title">Blockchain Certificate</h1>
          <p className="subtitle">
            สร้างความน่าเชื่อถือด้วยใบประกาศบนบล็อกเชน จัดเก็บ metadata บน IPFS และตรวจสอบความถูกต้องได้จากไฟล์ PDF เดิม — โครงสร้างเบา ใช้งานง่าย
          </p>
        </section>

        <section className="grid">
          <div className="card">
            <h3>📄 ออกใบประกาศ (Issuer)</h3>
            <p>อัปโหลด PDF → คำนวณ Hash → อัป IPFS → ส่งธุรกรรมออกเอกสาร</p>
            <div style={{marginTop:12}}>
              <Link className="btn" href="/issuer">ไปที่ Issuer</Link>
            </div>
          </div>

          <div className="card">
            <h3>🔎 ตรวจสอบใบประกาศ (Verify)</h3>
            <p>อัปโหลด PDF + กรอก <code>certId</code> เพื่อเช็คความถูกต้อง/การเพิกถอน</p>
            <div style={{marginTop:12}}>
              <Link className="btn" href="/verify">ไปที่ Verify</Link>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
