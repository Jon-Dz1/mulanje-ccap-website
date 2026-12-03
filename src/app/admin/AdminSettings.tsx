import { useEffect, useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";

const fields = [
  ["shortName", "Short name"], ["legalName", "Legal name"], ["tagline", "Tagline"], ["city", "City"],
  ["country", "Country"], ["address", "Address (one line per row)"], ["phoneDisplay", "Phone"], ["email", "Email"],
  ["facebook", "Facebook link"], ["youtube", "YouTube link"],
  ["sundayMorning", "Sunday worship time"], ["midweekStudy", "Midweek study time"],
] as const;
const settingKeys = [...fields.map(([key]) => key), "logoUrl"] as const;
type SaveNotice = { type: "success" | "error"; message: string };

async function getErrorMessage(response: Response, fallback: string) {
  const data = await response.json().catch(() => null) as { error?: string } | null;
  return data?.error || fallback;
}

export default function AdminSettings() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [settingsNotice, setSettingsNotice] = useState<SaveNotice | null>(null);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [logoLoading, setLogoLoading] = useState(false);
  const [logoNotice, setLogoNotice] = useState<string | null>(null);
  const logoUrl = values.logoUrl ?? "";

  useEffect(() => {
    fetch(apiUrl("/api/public/settings"))
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load settings.");
        return response.json() as Promise<{ items: { key: string; value: string }[] }>;
      })
      .then((data) => setValues(Object.fromEntries(data.items.map((item) => [item.key, item.value]))))
      .catch(() => setSettingsNotice({ type: "error", message: "Could not load settings." }));
  }, []);

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!values.phoneDisplay?.trim()) {
      setSettingsNotice({ type: "error", message: "Phone is required." });
      return;
    }
    const email = values.email?.trim() ?? "";
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSettingsNotice({ type: "error", message: "Enter a valid email address." });
      return;
    }
    setSettingsLoading(true);
    setSettingsNotice(null);
    try {
      const items = Object.fromEntries(settingKeys.map((key) => [key, values[key] ?? ""]));
      const response = await fetch(apiUrl("/api/admin/settings"), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ items }),
      });
      if (!response.ok) throw new Error(await getErrorMessage(response, "Could not save settings."));
      setSettingsNotice({ type: "success", message: "Saved successfully." });
    } catch (error) {
      setSettingsNotice({
        type: "error",
        message: error instanceof Error ? error.message : "Could not save settings. Check your connection and try again.",
      });
    } finally {
      setSettingsLoading(false);
    }
  }

  async function uploadLogo(file: File | undefined) {
    if (!file) return;
    setLogoLoading(true);
    setLogoNotice(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch(apiUrl("/api/admin/settings/logo-upload"), {
        method: "POST",
        credentials: "include",
        body: form,
      });
      if (!response.ok) throw new Error(await getErrorMessage(response, "Logo upload failed."));
      const result = await response.json() as { url: string };
      setValues((current) => ({ ...current, logoUrl: result.url }));
      setLogoNotice("Logo uploaded. Save changes to publish it.");
    } catch (error) {
      setLogoNotice(error instanceof Error ? error.message : "Logo upload failed.");
    } finally {
      setLogoLoading(false);
    }
  }

  const setField = (key: string, value: string) => setValues((current) => ({ ...current, [key]: value }));

  return (
    <div className="mx-auto max-w-[760px] space-y-8">
      <header>
        <h1 className="text-3xl font-semibold text-white">Site Settings</h1>
        <p className="mt-1 text-sm text-amber-200/75">Edit the parish details used across public pages.</p>
      </header>
      <section aria-labelledby="parish-settings-heading" className="space-y-4 rounded-xl border border-orange-900/40 bg-black/25 p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 id="parish-settings-heading" className="text-lg font-semibold text-white">Parish information</h2>
          <a href="/" target="_blank" rel="noopener noreferrer" className="shrink-0 text-sm text-amber-300 underline underline-offset-4 hover:text-amber-100">Preview on website</a>
        </div>
        <form onSubmit={saveSettings} noValidate className="space-y-4">
          {fields.map(([key, label]) => (
            <div key={key} className="space-y-2">
              <Label htmlFor={`setting-${key}`} className="text-amber-100/90">{label}</Label>
              {key === "tagline" || key === "address"
                ? <Textarea id={`setting-${key}`} value={values[key] ?? ""} onChange={(event) => setField(key, event.target.value)} rows={key === "address" ? 3 : 2} className="border-orange-900/50 bg-stone-900/80 text-white" />
                : <Input id={`setting-${key}`} type={key === "email" ? "email" : "text"} required={key === "email" || key === "phoneDisplay"} value={values[key] ?? ""} onChange={(event) => setField(key, event.target.value)} className="border-orange-900/50 bg-stone-900/80 text-white" />}
            </div>
          ))}
          <div className="space-y-2">
            <Label htmlFor="setting-logo" className="text-amber-100/90">Church logo</Label>
            <Input id="setting-logo" type="file" accept=".jpg,.jpeg,.png,.gif,.webp" disabled={logoLoading} onChange={(event) => void uploadLogo(event.target.files?.[0])} className="border-orange-900/50 bg-stone-900/80 text-white file:text-amber-100" />
            {logoUrl ? <img src={logoUrl} alt="Current church logo preview" className="size-20 rounded-full bg-white object-contain p-1" /> : null}
            {logoNotice ? <p className="text-sm text-amber-200/90" role="status">{logoNotice}</p> : null}
          </div>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Button type="submit" disabled={settingsLoading || logoLoading} className="bg-orange-500 text-black hover:bg-orange-400">
              <Save className="size-4" /> {settingsLoading ? "Saving…" : "Save changes"}
            </Button>
            {settingsNotice ? <p className={`text-sm ${settingsNotice.type === "success" ? "text-green-400" : "text-red-300"}`} role="status">{settingsNotice.message}</p> : null}
          </div>
        </form>
      </section>
    </div>
  );
}
