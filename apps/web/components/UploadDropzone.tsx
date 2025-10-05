import React, { useRef } from 'react'

type Props = {
  accept?: Record<string, string[]>
  maxSizeMB?: number
  onFile: (f: File | null) => void
}

export default function UploadDropzone({ accept, maxSizeMB = 20, onFile }: Props) {
  const ref = useRef<HTMLInputElement>(null)

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) { onFile(null); return }
    if (maxSizeMB && f.size > maxSizeMB * 1024 * 1024) {
      alert(`ไฟล์ใหญ่กว่า ${maxSizeMB}MB`)
      onFile(null)
      return
    }
    if (accept) {
      const ok = Object.keys(accept).some(m => f.type === m)
      if (!ok) {
        alert('ชนิดไฟล์ไม่ถูกต้อง (ต้องเป็น PDF)')
        onFile(null)
        return
      }
    }
    onFile(f)
  }

  return (
    <div>
      <input
        ref={ref}
        type="file"
        accept="application/pdf"
        onChange={onChange}
      />
    </div>
  )
}
