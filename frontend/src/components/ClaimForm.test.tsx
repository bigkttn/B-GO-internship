import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import App from '../App'
import { renderWithProviders } from '../test/render'

const USERS = [{ id: 1, name: 'Somchai', email: 's@example.com', role: 'employee', manager_id: 3 }]
const CATEGORIES = [{ id: 1, name: 'ค่าเดินทาง' }]

beforeEach(() => {
  localStorage.setItem('currentUserId', '1') // เลือก Somchai ไว้ก่อน เหมือนเคยเลือกแล้ว refresh
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (input) => {
      const url = String(input)
      if (url === '/api/v1/users') return Response.json(USERS)
      if (url === '/api/v1/categories') return Response.json(CATEGORIES)
      return Response.json({ error: { code: 'NOT_FOUND', message: 'not found' } }, { status: 404 })
    }),
  )
})

test('พิมพ์จำนวนเงินแล้วยอดรวมและจำนวนขั้นอนุมัติเปลี่ยนทันที', async () => {
  const user = userEvent.setup()
  renderWithProviders(<App />, '/claims/new')

  await user.type(await screen.findByLabelText('จำนวนเงิน (บาท)'), '0.1')
  await user.click(screen.getByRole('button', { name: '+ เพิ่มรายการ' }))
  await user.type(screen.getAllByLabelText('จำนวนเงิน (บาท)')[1], '5000')

  expect(screen.getByText(/ยอดรวม/)).toHaveTextContent('5,000.10')
  expect(screen.getByText(/ยอดรวม/)).toHaveTextContent('ต้องผ่านการอนุมัติ 2 ขั้น')
})

test('กดบันทึกโดยยังกรอกไม่ครบ แสดง error ที่ช่องนั้น และไม่ส่ง request', async () => {
  const user = userEvent.setup()
  renderWithProviders(<App />, '/claims/new')

  await user.type(await screen.findByLabelText('จำนวนเงิน (บาท)'), '12.345')
  await user.click(screen.getByRole('button', { name: 'บันทึกร่าง' }))

  expect(screen.getByLabelText('จำนวนเงิน (บาท)')).toHaveAccessibleDescription('กรอกเป็นตัวเลข ทศนิยมไม่เกิน 2 ตำแหน่ง')
  expect(screen.getByLabelText('หมวด')).toHaveAccessibleDescription('กรุณาเลือกหมวด')
  const methods = vi.mocked(fetch).mock.calls.map(([, init]) => init?.method ?? 'GET')
  expect(methods).not.toContain('POST')
})

test('ส่งใบจากหน้าแก้ไขแล้วไปหน้ารายละเอียด ไม่ค้างที่ข้อความแก้ไม่ได้', async () => {
  const user = userEvent.setup()
  let status = 'draft'
  const claim = () => ({
    id: 5,
    owner_id: 1,
    status,
    total_amount: 100,
    items: [{ id: 9, claim_id: 5, category_id: 1, amount: 100, expense_date: '2026-12-01', description: 'แท็กซี่' }],
  })
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (input) => {
      const url = String(input)
      if (url === '/api/v1/users') return Response.json(USERS)
      if (url === '/api/v1/categories') return Response.json(CATEGORIES)
      if (url === '/api/v1/claims/5/submit') status = 'pending_manager'
      if (url.endsWith('/actions')) return Response.json([])
      return Response.json(claim())
    }),
  )
  renderWithProviders(<App />, '/claims/5/edit')

  await user.click(await screen.findByRole('button', { name: 'ส่งใบเบิก' }))

  expect(await screen.findByRole('heading', { name: 'ใบเบิก #5' })).toBeInTheDocument()
  expect(await screen.findByText('รอหัวหน้าอนุมัติ')).toBeInTheDocument()
})
