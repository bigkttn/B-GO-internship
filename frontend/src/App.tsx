import { Navigate, Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { ClaimDetailPage } from "./pages/ClaimDetailPage";
import { ClaimsPage } from "./pages/ClaimsPage";
import { NotFoundPage } from "./pages/NotFoundPage";

// ทุก path ตรงกับแผนผังใน docs/screens.md
function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/claims" replace />} />
        <Route path="claims" element={<ClaimsPage />} />
        <Route path="approvals" element={<ComingSoon chapter={7} />} />
        <Route path="claims/new" element={<ComingSoon chapter={9} />} />
        <Route path="claims/:id" element={<ClaimDetailPage />} />
        <Route path="claims/:id/edit" element={<ComingSoon chapter={9} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

// shortcut: หน้าที่ยังไม่ได้ทำ จะถูกแทนในบทที่ระบุ
function ComingSoon({ chapter }: { chapter: number }) {
  return <p>หน้านี้จะทำในบทที่ {chapter}</p>;
}

export default App;
