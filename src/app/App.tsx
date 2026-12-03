import { useCallback, useEffect, useRef, useState } from "react";
import { RouterProvider } from "react-router";
import { router } from "./routes";
import { apiUrl } from "@/lib/apiBase";

type ServerStatus = "checking" | "online" | "offline";

export default function App() {
  const [serverStatus, setServerStatus] = useState<ServerStatus>("checking");
  const checkInFlight = useRef(false);
  const mounted = useRef(true);
  const activeRequest = useRef<AbortController | null>(null);

  const checkServer = useCallback(async () => {
    if (checkInFlight.current) return;

    checkInFlight.current = true;
    const controller = new AbortController();
    activeRequest.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 5_000);

    try {
      const response = await fetch(apiUrl("/api/health"), {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Health check failed (${response.status})`);
      const data = (await response.json()) as { ok?: boolean };
      if (data.ok !== true) throw new Error("Health check returned an invalid response");
      if (mounted.current) setServerStatus("online");
    } catch {
      if (mounted.current) setServerStatus("offline");
    } finally {
      window.clearTimeout(timeout);
      if (activeRequest.current === controller) activeRequest.current = null;
      checkInFlight.current = false;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void checkServer();
    const interval = window.setInterval(checkServer, 15_000);
    const handleOffline = () => setServerStatus("offline");
    const handleOnline = () => {
      setServerStatus("checking");
      void checkServer();
    };
    const handlePageShow = () => {
      setServerStatus("checking");
      void checkServer();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") handlePageShow();
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      mounted.current = false;
      window.clearInterval(interval);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      activeRequest.current?.abort();
    };
  }, [checkServer]);

  if (serverStatus !== "online") {
    const checking = serverStatus === "checking";

    return (
      <main
        role={checking ? "status" : "alert"}
        style={{
          alignItems: "center",
          background: "#fff",
          color: "#1f2937",
          display: "flex",
          fontFamily: "system-ui, sans-serif",
          justifyContent: "center",
          minHeight: "100vh",
          padding: "24px",
          textAlign: "center",
        }}
      >
        <div>
          <h1 style={{ fontSize: "1.5rem", margin: "0 0 12px" }}>
            {checking ? "Checking connection" : "Website temporarily unavailable"}
          </h1>
          <p style={{ color: "#4b5563", margin: "0 0 20px" }}>
            {checking
              ? "Please wait while we contact the website server."
              : "The website server is not responding. Please try again shortly."}
          </p>
          {!checking && (
            <button
              onClick={() => {
                setServerStatus("checking");
                void checkServer();
              }}
              style={{
                background: "#fff",
                border: "1px solid #9ca3af",
                borderRadius: "6px",
                color: "#1f2937",
                cursor: "pointer",
                font: "inherit",
                padding: "8px 16px",
              }}
              type="button"
            >
              Try again
            </button>
          )}
        </div>
      </main>
    );
  }

  return <RouterProvider router={router} />;
}