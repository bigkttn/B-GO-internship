import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { isClientError } from "./api/client";
import App from "./App.tsx";
import { CurrentUserProvider } from "./context/CurrentUserProvider";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // error 4xx (เช่น 403, 404) ลองใหม่กี่ครั้งก็ได้ผลเดิม ลองซ้ำเฉพาะ error อื่น และไม่เกิน 2 ครั้ง
      retry: (failureCount, error) => !isClientError(error) && failureCount < 2,
    },
  },
});
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <CurrentUserProvider>
          <App />
        </CurrentUserProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
