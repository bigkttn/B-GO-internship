// type ทั้งหมดตรงกับdocs/api-spec.md ของ backend ถ้าแก้ spec ต้องแก้ที่นี่ด้วย

export type Role = 'employee' | 'manager' | 'finance'

export type ClaimStatus = 
    | 'draft'
    | 'pending_manager'
    | 'pending_finance'
    | 'approved'
    | 'rejected'
    | 'returned'

export type ActionType = 'submit' | 'approve' | 'reject' | 'return'

// response

export interface User{
    id: number
    name: string
    email: string
    role: Role
    manager_id: number | null
    created_at: string
    updated_at: string
}

export interface Category {
    id: number
    name: string
}

export interface ExpenseItem {
    id: number
    claim_id: number
    category_id: number
    amount: number
    expense_date: string// YYYY-MM-DD
    description: string
    created_at: string
    updated_at: string
}

export interface Claim{
    id: number
    owner_id: number
    status: ClaimStatus
    total_amount: number
    submitted_at: string | null
    created_at: string
    updated_at: string
    items: ExpenseItem[]
}

export interface ClaimAction {
    id: number
    claim_id: number
    actor_id: number
    action: ActionType
    from_status: ClaimStatus
    to_status: ClaimStatus
    reason: string | null
    created_at: string
}

export interface Page<T>{
    data: T[]
    page: number
    page_size: number
    total: number
}

export interface ErrorResponse{
    error: {code: string; message: string; field?: string}
}

//request

export interface ListClaimsParams{
    status?: ClaimStatus
    page?: number
    page_size?: number
}

export interface ReplaceItemsRequest {
    items: ItemInput[]
}

export interface ActionRequest{
    reason?: string
}

export interface ItemInput {
    category_id: number
    amount: number
    expense_date: string
    description: string
}