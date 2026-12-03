import { useEffect, useState, type FormEvent } from "react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

async function getErrorMessage(response: Response, fallback: string) {
  const data = await response.json().catch(() => null) as { error?: string } | null;
  return data?.error || fallback;
}

export default function AdminBackupCard() {
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [backupLoading, setBackupLoading] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [backupFile, setBackupFile] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [passwordPromptOpen, setPasswordPromptOpen] = useState(false);
  const [justDownloaded, setJustDownloaded] = useState(false);

  const backupIsOverdue = Boolean(lastBackupAt)
    && Date.now() - new Date(lastBackupAt!).getTime() > 30 * 24 * 60 * 60 * 1000;

  useEffect(() => {
    void loadBackupStatus();
  }, []);

  async function loadBackupStatus() {
    try {
      const response = await fetch(apiUrl("/api/admin/backup/status"), { credentials: "include", cache: "no-store" });
      if (!response.ok) throw new Error(await getErrorMessage(response, "Could not load backup status."));
      const data = await response.json() as { isMainAdmin: boolean; lastBackupAt: string | null };
      if (!data.isMainAdmin) throw new Error("Backup settings are available to the main admin only.");
      setLastBackupAt(data.lastBackupAt);
    } catch (error) {
      setBackupNotice(error instanceof Error ? error.message : "Could not load backup status.");
    }
  }

  async function downloadBackup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBackupLoading(true);
    setBackupNotice(null);
    setBackupFile(null);
    try {
      const response = await fetch(apiUrl("/api/admin/backup/download"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) throw new Error(await getErrorMessage(response, "Could not create the backup."));
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      const filename = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1]
        || `mulanje-backup-${new Date().toISOString().slice(0, 10)}.zip`;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setLastBackupAt(new Date().toISOString());
      setJustDownloaded(true);
      setBackupFile(`${filename}, ${(blob.size / (1024 * 1024)).toFixed(1)} MB`);
      setBackupNotice("Backup downloaded.");
      setPassword("");
      setPasswordPromptOpen(false);
    } catch (error) {
      setBackupNotice(error instanceof Error ? error.message : "Could not create the backup.");
    } finally {
      setBackupLoading(false);
    }
  }

  return (
    <section aria-labelledby="backup-heading" className="space-y-4 rounded-xl border border-orange-900/40 bg-black/25 p-6">
      <div>
        <h2 id="backup-heading" className="text-lg font-semibold text-white">Backup</h2>
        {lastBackupAt ? (
          <>
            <p className={`mt-1 text-sm ${justDownloaded ? "text-green-400" : "text-stone-300"}`}>
              Last backup: {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(lastBackupAt))}
            </p>
            {backupIsOverdue ? <p className="mt-1 text-sm text-amber-300">Backup is overdue. Download a new one</p> : null}
          </>
        ) : <p className="mt-1 text-sm text-stone-300">No backup yet. Download one now.</p>}
      </div>
      <p className="text-sm text-stone-300">Includes the database and all uploaded images, sermons and documents.</p>
      {!passwordPromptOpen ? (
        <Button type="button" disabled={backupLoading} onClick={() => { setPasswordPromptOpen(true); setBackupNotice(null); }}>
          Download backup
        </Button>
      ) : (
        <form className="max-w-md space-y-3 rounded-lg border border-orange-900/50 bg-black/30 p-4" onSubmit={(event) => void downloadBackup(event)}>
          <div className="space-y-2">
            <Label htmlFor="backup-password" className="text-amber-100/90">Enter your password to continue</Label>
            <Input
              id="backup-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="border-orange-900/50 bg-stone-900/80 text-white"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={backupLoading || !password}>
              {backupLoading ? "Preparing backup..." : "Download backup"}
            </Button>
            <Button type="button" variant="outline" disabled={backupLoading} onClick={() => { setPasswordPromptOpen(false); setPassword(""); }}>
              Cancel
            </Button>
          </div>
        </form>
      )}
      {backupFile ? <p className="text-sm text-green-400" role="status">{backupFile}</p> : null}
      <p className="text-xs text-stone-400">Keep the file on a flash disk or Google Drive. It contains private data.</p>
      {backupNotice ? <p className="text-sm text-amber-200/90" role="status">{backupNotice}</p> : null}
    </section>
  );
}
