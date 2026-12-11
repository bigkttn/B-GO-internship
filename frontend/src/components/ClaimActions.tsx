import { CheckCircle2, Pencil, RotateCcw, Send, Trash2, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { errorMessage } from '../api/errors'
import { useClaimAction, useDeleteClaim } from '../api/queries'
import type { Claim, User } from '../api/types'
import { useToast } from '../context/toast'
import { claimPermissions } from '../lib/approval'
import { ConfirmDialog } from './ConfirmDialog'

type DialogKind = 'reject' | 'return' | 'delete'

// กำหนดข้อความ สีปุ่มยืนยัน และเงื่อนไขว่าต้องกรอกเหตุผลหรือไม่ สำหรับหน้าต่างยืนยันแต่ละแบบ
const DIALOG = {
  reject: {
    title: 'ปฏิเสธใบเบิกนี้? ปฏิเสธแล้วแก้ไขหรือส่งใหม่ไม่ได้',
    confirmLabel: 'ยืนยันปฏิเสธ',
    confirmTone: 'danger' as const,
    needReason: true,
  },
  return: {
    title: 'ส่งกลับให้เจ้าของแก้ไข?',
    confirmLabel: 'ยืนยันส่งกลับ',
    confirmTone: 'primary' as const,
    needReason: true,
  },
  delete: {
    title: 'ลบใบเบิกนี้? ลบแล้วกู้คืนไม่ได้',
    confirmLabel: 'ยืนยันลบ',
    confirmTone: 'danger' as const,
    needReason: false,
  },
}

// ปุ่มตาม role และสถานะ ตรงกับตารางข้อ 3 ใน docs/screens.md
export function ClaimActions({ user, claim, owner }: { user: User; claim: Claim; owner: User | undefined }) {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const act = useClaimAction(user.id, claim.id)
  const remove = useDeleteClaim(user.id)
  const [dialog, setDialog] = useState<DialogKind | null>(null)
  const { canEdit, canSubmit, canDecide } = claimPermissions(user, claim, owner)
  const busy = act.isPending || remove.isPending

  function openDialog(kind: DialogKind) {
    act.reset() // ล้าง error เก่าของปุ่มก่อนหน้า ไม่ให้ไปโผล่ในหน้าต่างใหม่
    remove.reset()
    setDialog(kind)
  }

  // ส่งคำสั่งลบหรือเปลี่ยนสถานะตามชนิดของ dialog ที่ผู้ใช้ยืนยัน
  function confirm(reason: string) {
    if (dialog === 'delete') {
      remove.mutate(claim.id, {
        onSuccess: () => {
          showToast('ลบใบเบิกเรียบร้อยแล้ว', 'info')
          navigate('/claims', { replace: true })
        },
      })
    } else if (dialog) {
      const kind = dialog
      act.mutate(
        { action: kind, reason },
        {
          onSuccess: () => {
            setDialog(null)
            showToast(
              kind === 'return' ? 'ส่งกลับใบเบิกให้เจ้าของแก้ไขแล้ว' : 'ปฏิเสธใบเบิกแล้ว',
              'info',
            )
          },
        },
      )
    }
  }

  if (!canEdit && !canDecide) return null

  return (
    <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
      {canEdit && (
        <Link
          to={`/claims/${claim.id}/edit`}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-slate-50 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:ring-blue-400"
        >
          <Pencil size={16} aria-hidden="true" />
          แก้ไข
        </Link>
      )}
      {canSubmit && (
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            act.mutate(
              { action: 'submit' },
              { onSuccess: () => showToast('ส่งใบเบิกเรียบร้อยแล้ว', 'success') },
            )
          }
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-brand-hover active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 dark:focus-visible:ring-blue-400"
        >
          <Send size={16} aria-hidden="true" />
          ส่งใบเบิก
        </button>
      )}
      {canEdit && (
        <button
          type="button"
          disabled={busy}
          onClick={() => openDialog('delete')}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-red-100 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-red-500 disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300 dark:hover:bg-red-950"
        >
          <Trash2 size={16} aria-hidden="true" />
          ลบใบ
        </button>
      )}
      {canDecide && (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              act.mutate(
                { action: 'approve' },
                { onSuccess: () => showToast('อนุมัติใบเบิกเรียบร้อยแล้ว', 'success') },
              )
            }
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-brand-hover active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 dark:focus-visible:ring-blue-400"
          >
            <CheckCircle2 size={16} aria-hidden="true" />
            อนุมัติ
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => openDialog('return')}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-slate-50 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:ring-blue-400"
          >
            <RotateCcw size={16} aria-hidden="true" />
            ส่งกลับ
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => openDialog('reject')}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-red-100 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-red-500 disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300 dark:hover:bg-red-950"
          >
            <XCircle size={16} aria-hidden="true" />
            ปฏิเสธ
          </button>
        </>
      )}
      {dialog === null && act.isError && (
        <p
          role="alert"
          className="basis-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
        >
          {errorMessage(act.error)}
        </p>
      )}
      {dialog && (
        <ConfirmDialog
          {...DIALOG[dialog]}
          pending={busy}
          error={dialog === 'delete' ? remove.error : act.error}
          onConfirm={confirm}
          onCancel={() => setDialog(null)}
        />
      )}
    </div>
  )
}
