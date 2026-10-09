import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router";
import { apiUrl } from "@/lib/apiBase";

export default function AdminGate() {
  const [state, setState] = useState<"loading" | "in" | "out">("loading");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch(apiUrl("/api/auth/me"), { credentials: "include" });
        if (!cancelled) setState(r.ok ? "in" : "out");
      } catch {
        if (!cancelled) setState("out");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (state === "loading") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-amber-200/90 text-sm">
        Verifying secure session…
      </div>
    );
  }
  if (state === "out") return <Navigate to="/admin/login" replace />;
  return <Outlet />;
}
