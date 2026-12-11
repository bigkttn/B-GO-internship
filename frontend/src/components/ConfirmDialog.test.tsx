import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { ConfirmDialog } from './ConfirmDialog'

test('ปฏิเสธต้องกรอกเหตุผลก่อน ถึงจะเรียก onConfirm', async () => {
  const user = userEvent.setup()
  const onConfirm = vi.fn()
  render(
    <ConfirmDialog
      title="ปฏิเสธใบเบิกนี้?"
      confirmLabel="ยืนยันปฏิเสธ"
      needReason
      pending={false}
      error={null}
      onConfirm={onConfirm}
      onCancel={() => {}}
    />,
  )

  await user.click(screen.getByRole('button', { name: 'ยืนยันปฏิเสธ' }))
  expect(screen.getByText('กรุณากรอกเหตุผล')).toBeInTheDocument()
  expect(onConfirm).not.toHaveBeenCalled()

  await user.type(screen.getByLabelText('เหตุผล'), '  ไม่ใช่ค่าใช้จ่ายของงาน  ')
  await user.click(screen.getByRole('button', { name: 'ยืนยันปฏิเสธ' }))
  expect(onConfirm).toHaveBeenCalledWith('ไม่ใช่ค่าใช้จ่ายของงาน')
})
