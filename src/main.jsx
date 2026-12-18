import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import toast, { Toaster } from "react-hot-toast";
import AppRoutes from "./routes/AppRoutes";
import ErrorBoundary from "./components/common/ErrorBoundary";
import "./styles/index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      retry: 1,
    },
  },
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        reg.addEventListener("updatefound", () => {
          const nextWorker = reg.installing;
          if (!nextWorker) return;
          nextWorker.addEventListener("statechange", () => {
            if (nextWorker.state === "installed" && navigator.serviceWorker.controller) {
              toast(
                (t) => (
                  <span className="flex items-center gap-2 text-xs">
                    Update available
                    <button
                      type="button"
                      onClick={() => {
                        nextWorker.postMessage({ type: "SKIP_WAITING" });
                        toast.dismiss(t.id);
                        window.location.reload();
                      }}
                      className="px-2 py-1 rounded bg-red-600 text-white font-semibold"
                    >
                      Refresh
                    </button>
                  </span>
                ),
                { duration: 10000 }
              );
            }
          });
        });
      })
      .catch(() => null);
  });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AppRoutes />
        <Toaster position="top-right" />
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>
);
