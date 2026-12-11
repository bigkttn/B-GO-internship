import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'
import { STATE_CARD_PRIMARY_ACTION, StateCard } from '../components/StateCard'

// หน้า 404 แสดงเมื่อเข้า URL ที่ไม่มีอยู่หรือพารามิเตอร์ :id ไม่ถูกต้อง
export function NotFoundPage() {
  return (
    <StateCard
      tone="not-found"
      title="ไม่พบหน้านี้"
      description="ลิงก์อาจไม่ถูกต้องหรือรายการที่คุณค้นหาไม่มีอยู่ในระบบ"
      action={
        <Link to="/claims" className={STATE_CARD_PRIMARY_ACTION}>
          <ArrowLeft size={16} aria-hidden="true" />
          กลับไปหน้ารายการใบเบิก
        </Link>
      }
    />
  )
}
