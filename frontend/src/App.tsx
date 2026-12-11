import { Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { ApprovalsPage } from './pages/ApprovalsPage'
import { ClaimDetailPage } from './pages/ClaimDetailPage'
import { ClaimsPage } from './pages/ClaimsPage'
import { EditClaimPage } from './pages/EditClaimPage'
import { NewClaimPage } from './pages/NewClaimPage'
import { NotFoundPage } from './pages/NotFoundPage'

// ทุก path ตรงกับแผนผังใน docs/screens.md
function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/claims" replace />} />
        <Route path="claims" element={<ClaimsPage />} />
        <Route path="approvals" element={<ApprovalsPage />} />
        <Route path="claims/new" element={<NewClaimPage />} />
        <Route path="claims/:id" element={<ClaimDetailPage />} />
        <Route path="claims/:id/edit" element={<EditClaimPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App
