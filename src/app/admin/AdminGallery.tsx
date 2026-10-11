import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import ImageUploadEditor from "./ImageUploadEditor";

type Item = {
  id: string;
  folderId: string;
  kind: "image" | "video";
  url: string;
  thumbUrl: string;
  caption: string;
  published: boolean;
  sortOrder: number;
};
type Folder = {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverUrl: string;
  published: boolean;
  sortOrder: number;
  items: Item[];
};
type FolderForm = Omit<Folder, "id" | "items">;
type ItemForm = Omit<Item, "id">;

const emptyFolder: FolderForm = {
  slug: "",
  title: "",
  description: "",
  coverUrl: "",
  published: true,
  sortOrder: 0,
};
const emptyItem: ItemForm = {
  folderId: "",
  kind: "image",
  url: "",
  thumbUrl: "",
  caption: "",
  published: true,
  sortOrder: 0,
};
const fieldClass = "border-orange-900/50 bg-stone-900/80 text-white";

async function responseError(response: Response, fallback: string) {
  const result = await response.json().catch(() => ({})) as { error?: string };
  return result.error ?? fallback;
}

export default function AdminGallery() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [folder, setFolder] = useState<FolderForm>(emptyFolder);
  const [item, setItem] = useState<ItemForm>(emptyItem);
  const [editingFolder, setEditingFolder] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(apiUrl("/api/admin/gallery/folders"), { credentials: "include" });
    if (!response.ok) throw new Error(await responseError(response, "Could not load gallery."));
    const loadedFolders = ((await response.json()) as { items: Folder[] }).items;
    setFolders(loadedFolders);
    const existingItemIds = new Set(loadedFolders.flatMap((value) => value.items.map((media) => media.id)));
    setSelectedItems((selected) => selected.filter((id) => existingItemIds.has(id)));
  }, []);

  useEffect(() => { void load().catch(() => setMsg("Could not load gallery.")); }, [load]);

  function resetFolder() {
    setEditingFolder(null);
    setFolder(emptyFolder);
  }

  function resetItem() {
    setEditingItem(null);
    setItem(emptyItem);
  }

  function editFolder(value: Folder) {
    setEditingItem(null);
    setEditingFolder(value.id);
    setFolder({
      slug: value.slug,
      title: value.title,
      description: value.description,
      coverUrl: value.coverUrl,
      published: value.published,
      sortOrder: value.sortOrder,
    });
    setMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function editItem(value: Item) {
    setEditingFolder(null);
    setEditingItem(value.id);
    setItem({
      folderId: value.folderId,
      kind: value.kind,
      url: value.url,
      thumbUrl: value.thumbUrl,
      caption: value.caption,
      published: value.published,
      sortOrder: value.sortOrder,
    });
    setMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function uploadMedia(file: File, target: "item" | "folder") {
    setUploading(true);
    setMsg(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(apiUrl("/api/admin/news-media-upload"), {
        method: "POST",
        credentials: "include",
        body,
      });
      const result = await response.json().catch(() => ({})) as {
        url?: string;
        mediaType?: "image" | "video";
        error?: string;
      };
      if (!response.ok || !result.url || !result.mediaType) {
        throw new Error(result.error ?? "Media upload failed.");
      }
      if (target === "folder" && result.mediaType !== "image") {
        throw new Error("Folder cover images must be image files.");
      }
      if (target === "folder") {
        setFolder((value) => ({ ...value, coverUrl: result.url! }));
      } else {
        setItem((value) => ({
          ...value,
          kind: result.mediaType!,
          url: result.url!,
          thumbUrl: result.mediaType === "image" ? result.url! : value.thumbUrl,
        }));
      }
      setMsg("Media uploaded. Save the form to add it to the gallery.");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not reach the server to upload media.";
      setMsg(message);
      throw cause instanceof Error ? cause : new Error(message);
    } finally {
      setUploading(false);
    }
  }

  async function uploadThumbnail(file: File) {
    setUploading(true);
    setMsg(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(apiUrl("/api/admin/news-media-upload"), {
        method: "POST",
        credentials: "include",
        body,
      });
      const result = await response.json().catch(() => ({})) as {
        url?: string;
        mediaType?: "image" | "video";
        error?: string;
      };
      if (!response.ok || !result.url || result.mediaType !== "image") {
        throw new Error(result.error ?? "Thumbnail image upload failed.");
      }
      setItem((value) => ({ ...value, thumbUrl: result.url! }));
      setMsg("Edited thumbnail uploaded. Save the media item to keep it.");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not reach the server to upload the thumbnail.";
      setMsg(message);
      throw cause instanceof Error ? cause : new Error(message);
    } finally {
      setUploading(false);
    }
  }

  async function saveFolder(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const response = await fetch(apiUrl(editingFolder ? `/api/admin/gallery/folders/${editingFolder}` : "/api/admin/gallery/folders"), {
        method: editingFolder ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(folder),
      });
      if (!response.ok) {
        setMsg(await responseError(response, "Could not save folder."));
        return;
      }
      resetFolder();
      await load();
      setMsg(editingFolder ? "Folder updated." : "Folder created.");
    } catch {
      setMsg("Could not reach the server to save the folder.");
    } finally {
      setSaving(false);
    }
  }

  async function saveItem(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const response = await fetch(apiUrl(editingItem ? `/api/admin/gallery/items/${editingItem}` : "/api/admin/gallery/items"), {
        method: editingItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(item),
      });
      if (!response.ok) {
        setMsg(await responseError(response, "Could not save media item."));
        return;
      }
      resetItem();
      await load();
      setMsg(editingItem ? "Media item updated." : "Media item added.");
    } catch {
      setMsg("Could not reach the server to save the media item.");
    } finally {
      setSaving(false);
    }
  }

  async function removeFolder(value: Folder) {
    if (!confirm(`Delete "${value.title}" and all ${value.items.length} media item(s) in it?`)) return;
    setMsg(null);
    try {
      const response = await fetch(apiUrl(`/api/admin/gallery/folders/${value.id}`), { method: "DELETE", credentials: "include" });
      if (!response.ok) {
        setMsg(await responseError(response, "Could not delete folder."));
        return;
      }
      await load();
      setMsg("Folder and its media items deleted.");
    } catch {
      setMsg("Could not reach the server to delete the folder.");
    }
  }

  async function removeSelectedItems() {
    if (!selectedItems.length || !confirm(`Delete ${selectedItems.length} selected media item(s)?`)) return;
    setMsg(null);
    try {
      const responses = await Promise.all(selectedItems.map((id) =>
        fetch(apiUrl(`/api/admin/gallery/items/${id}`), { method: "DELETE", credentials: "include" }),
      ));
      const failed = responses.filter((response) => !response.ok).length;
      await load();
      setSelectedItems([]);
      setMsg(failed ? `${failed} selected media item(s) could not be deleted.` : "Selected media items deleted.");
    } catch {
      await load().catch(() => undefined);
      setMsg("Could not reach the server to delete selected media.");
    }
  }

  async function removeItem(value: Item) {
    if (!confirm(`Delete this ${value.kind}?`)) return;
    setMsg(null);
    try {
      const response = await fetch(apiUrl(`/api/admin/gallery/items/${value.id}`), { method: "DELETE", credentials: "include" });
      if (!response.ok) {
        setMsg(await responseError(response, "Could not delete media item."));
        return;
      }
      setSelectedItems((selected) => selected.filter((id) => id !== value.id));
      await load();
      setMsg("Media item deleted.");
    } catch {
      setMsg("Could not reach the server to delete media item.");
    }
  }

  function toggleItem(id: string) {
    setSelectedItems((selected) => selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]);
  }

  const allItems = folders.flatMap((value) => value.items);
  const allSelected = allItems.length > 0 && allItems.every((value) => selectedItems.includes(value.id));

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="text-3xl font-semibold text-white">Gallery</h1>
        <p className="mt-1 text-sm text-amber-200/75">Manage gallery folders and the media items stored in each folder.</p>
      </div>
      {msg ? <p role="status" className="rounded-md border border-orange-900/40 bg-black/30 p-3 text-sm text-amber-200/90">{msg}</p> : null}

      <form onSubmit={saveFolder} className="space-y-4 rounded-xl border border-orange-900/40 bg-black/25 p-6">
        <h2 className="text-lg font-medium text-white">{editingFolder ? "Edit folder" : "New folder"}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {(["title", "slug"] as const).map((key) => (
            <div key={key} className="space-y-2">
              <Label className="text-amber-100/90">{key === "title" ? "Title" : "Slug"}</Label>
              <Input required value={folder[key]} onChange={(event) => setFolder((value) => ({ ...value, [key]: event.target.value }))} className={fieldClass} />
            </div>
          ))}
          <div className="space-y-2">
            <Label className="text-amber-100/90">Cover image URL</Label>
            <Input required value={folder.coverUrl} onChange={(event) => setFolder((value) => ({ ...value, coverUrl: event.target.value }))} className={fieldClass} />
            <ImageUploadEditor accept="image/*" disabled={uploading} ariaLabel="Upload folder cover image" onFileReady={(file) => uploadMedia(file, "folder")} className={`${fieldClass} file:text-amber-100`} />
            {folder.coverUrl ? <img src={folder.coverUrl} alt="Folder cover preview" className="h-24 w-36 rounded-md object-cover" /> : null}
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-amber-100/90">Description</Label>
            <Textarea value={folder.description} onChange={(event) => setFolder((value) => ({ ...value, description: event.target.value }))} className={fieldClass} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-amber-100/90">
          <input type="checkbox" checked={folder.published} onChange={(event) => setFolder((value) => ({ ...value, published: event.target.checked }))} />
          Published on public site
        </label>
        <div className="flex gap-2">
          <Button disabled={saving || uploading} className="bg-orange-600 text-white hover:bg-orange-500">{saving ? "Saving..." : editingFolder ? "Save folder" : "Create folder"}</Button>
          {editingFolder ? <Button type="button" variant="outline" onClick={resetFolder}><X className="size-4" /> Cancel</Button> : null}
        </div>
      </form>

      <form onSubmit={saveItem} className="space-y-4 rounded-xl border border-orange-900/40 bg-black/25 p-6">
        <h2 className="text-lg font-medium text-white">{editingItem ? "Edit media item" : "Add media item"}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-amber-100/90">Folder</Label>
            <select required value={item.folderId} onChange={(event) => setItem((value) => ({ ...value, folderId: event.target.value }))} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
              <option value="">Select folder</option>
              {folders.map((value) => <option key={value.id} value={value.id}>{value.title}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Type</Label>
            <select value={item.kind} onChange={(event) => setItem((value) => ({ ...value, kind: event.target.value as ItemForm["kind"] }))} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
              <option value="image">Image</option>
              <option value="video">Video</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Media URL</Label>
            <Input required value={item.url} onChange={(event) => setItem((value) => ({ ...value, url: event.target.value }))} className={fieldClass} />
            <ImageUploadEditor accept="image/*,video/*" disabled={uploading} ariaLabel="Upload gallery image or video" onFileReady={(file) => uploadMedia(file, "item")} className={`${fieldClass} file:text-amber-100`} />
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Thumbnail URL (optional)</Label>
            <Input value={item.thumbUrl} onChange={(event) => setItem((value) => ({ ...value, thumbUrl: event.target.value }))} className={fieldClass} />
            <ImageUploadEditor accept="image/*" disabled={uploading} ariaLabel="Upload edited gallery thumbnail" onFileReady={uploadThumbnail} className={`${fieldClass} file:text-amber-100`} />
          </div>
          <div className="space-y-2">
            <Label className="text-amber-100/90">Caption</Label>
            <Input value={item.caption} onChange={(event) => setItem((value) => ({ ...value, caption: event.target.value }))} className={fieldClass} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-amber-100/90">
          <input type="checkbox" checked={item.published} onChange={(event) => setItem((value) => ({ ...value, published: event.target.checked }))} />
          Published on public site
        </label>
        {item.url ? item.kind === "image" ? <img src={item.thumbUrl || item.url} alt="Media preview" className="h-28 max-w-48 rounded-md object-cover" /> : <a href={item.url} target="_blank" rel="noreferrer" className="text-sm text-amber-200 underline">Preview video</a> : null}
        <div className="flex gap-2">
          <Button disabled={saving || uploading || folders.length === 0} className="bg-orange-600 text-white hover:bg-orange-500">{saving ? "Saving..." : editingItem ? "Save media item" : "Add item"}</Button>
          {editingItem ? <Button type="button" variant="outline" onClick={resetItem}><X className="size-4" /> Cancel</Button> : null}
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-amber-100/80">{selectedItems.length} media item(s) selected</p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" disabled={!allItems.length} onClick={() => setSelectedItems(allSelected ? [] : allItems.map((value) => value.id))}>
            {allSelected ? "Clear selection" : "Select all media"}
          </Button>
          <Button type="button" variant="destructive" disabled={!selectedItems.length} onClick={() => void removeSelectedItems()}>
            <Trash2 className="size-4" /> Delete selected ({selectedItems.length})
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {folders.map((value) => (
          <section key={value.id} className="space-y-3 rounded-xl border border-orange-900/35 bg-black/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {value.coverUrl ? <img src={value.coverUrl} alt="" className="size-14 rounded-md object-cover" /> : null}
                <div>
                  <h2 className="font-medium text-white">{value.title}</h2>
                  <p className="text-xs text-amber-200/70">/{value.slug} · {value.items.length} items · {value.published ? "Published" : "Unpublished"}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => editFolder(value)} aria-label={`Edit ${value.title}`}>
                  <Pencil className="size-4" /> Edit
                </Button>
                <Button type="button" variant="outline" size="sm" className="border-red-900/50 text-red-300" onClick={() => void removeFolder(value)} aria-label={`Delete ${value.title}`}>
                  <Trash2 className="size-4" /> Delete
                </Button>
              </div>
            </div>
            {value.items.length ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {value.items.map((media) => (
                  <li key={media.id} className="flex min-w-0 items-center gap-3 rounded-lg border border-orange-900/30 bg-black/25 p-3">
                    <input type="checkbox" checked={selectedItems.includes(media.id)} onChange={() => toggleItem(media.id)} aria-label={`Select ${media.caption || media.kind}`} />
                    {media.kind === "image" ? (
                      <img src={media.thumbUrl || media.url} alt={media.caption || "Gallery image"} className="size-16 shrink-0 rounded object-cover" />
                    ) : (
                      <a href={media.url} target="_blank" rel="noreferrer" className="flex size-16 shrink-0 items-center justify-center rounded bg-stone-800 text-xs text-amber-200">Video</a>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-amber-100/90">{media.caption || media.url}</p>
                      <p className="text-xs text-amber-200/60">{media.kind} · {media.published ? "Published" : "Unpublished"}</p>
                    </div>
                    <Button type="button" variant="ghost" size="icon" onClick={() => editItem(media)} aria-label={`Edit ${media.caption || media.kind}`}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" onClick={() => void removeItem(media)} aria-label={`Delete ${media.caption || media.kind}`}>
                      <Trash2 className="size-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-amber-200/60">No media in this folder yet.</p>}
          </section>
        ))}
      </div>
    </div>
  );
}
