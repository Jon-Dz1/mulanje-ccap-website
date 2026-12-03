import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/apiBase";
import AdminBackupCard from "./AdminBackupCard";

export default function AdminBackup() {
  const [isMainAdmin, setIsMainAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void fetch(apiUrl("/api/admin/backup/status"), { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not verify backup access.");
        const data = await response.json() as { isMainAdmin: boolean };
        if (active) setIsMainAdmin(data.isMainAdmin);
      })
      .catch(() => {
        if (active) setIsMainAdmin(false);
      });
    return () => { active = false; };
  }, []);

  if (isMainAdmin === null) return <p className="text-sm text-stone-300" role="status">Loading backup settings…</p>;
  if (!isMainAdmin) return <p className="text-sm text-red-300" role="alert">Access denied</p>;

  return (
    <div className="mx-auto max-w-[760px] space-y-8">
      <header>
        <h1 className="text-3xl font-semibold text-white">Backup</h1>
        <p className="mt-1 text-sm text-amber-200/75">Download a copy of all website content and uploaded files.</p>
      </header>
      <AdminBackupCard />
      <section aria-labelledby="backup-how-to-heading" className="space-y-3">
        <h2 id="backup-how-to-heading" className="text-lg font-semibold text-white">How to use</h2>
        <ol className="list-decimal list-outside space-y-2 pl-[1.2rem] text-sm text-stone-400">
          <li>Click Download backup and enter your password.</li>
          <li>Save the file to a flash disk or Google Drive.</li>
          <li>Do this once a month and before any big change.</li>
          <li>Need to restore? Contact Jon Dziwani at jondziwani@icloud.com or 0997219958. Do not delete anything first.</li>
        </ol>
      </section>
    </div>
  );
}
