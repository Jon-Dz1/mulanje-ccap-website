import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ImageIcon, ImagePlus, Pencil, Plus, Trash2, Upload, Video, X } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Progress } from "../components/ui/progress";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import { getYouTubeEmbedUrl } from "../lib/galleryYoutube";
import ImageUploadEditor from "./ImageUploadEditor";

type Item = {
  id: string;
  folderId: string;
  kind: "image" | "video";
  url: string;
  thumbUrl: string;
  caption: string;
  description: string;
  published: boolean;
  sortOrder: number;
};
type Folder = {
  id: string;
  slug: string;
  title: string;
  description: string;
  eventDate: string;
  coverUrl: string;
  published: boolean;
  sortOrder: number;
  items: Item[];
};
type FolderForm = Omit<Folder, "id" | "items">;
type ItemForm = Omit<Item, "id">;
type UploadEntry = {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: "queued" | "uploading" | "ready" | "error";
  kind?: Item["kind"];
  url?: string;
  thumbUrl?: string;
  caption: string;
  description: string;
  error?: string;
};

const emptyFolder: FolderForm = {
  slug: "",
  title: "",
  description: "",
  eventDate: "",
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
  description: "",
  published: true,
  sortOrder: 0,
};
const fieldClass = "border-orange-900/50 bg-stone-900/80 text-white";
const MAX_GALLERY_IMAGE_BYTES = 10_000_000;
const MAX_GALLERY_VIDEO_BYTES = 100_000_000;
const GALLERY_VIDEO_EXTENSIONS = ["mp4"];

function isManagedGalleryUrl(value: string) {
  try {
    const filename = new URL(value, window.location.origin).pathname.split("/").pop() ?? "";
    return /^gallery-\d+-[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}(?:-thumb)?\.(?:webp|mp4|m4v|mov|webm|mkv)$/i.test(filename);
  } catch {
    return false;
  }
}

function mediaFileName(value: string) {
  try {
    const name = decodeURIComponent(new URL(value, window.location.origin).pathname.split("/").pop() ?? "");
    return name.replace(/^gallery-\d+-[a-f0-9-]{36}-/i, "");
  } catch {
    return "";
  }
}

function folderSlug(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);
}

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value, window.location.origin);
    const relativeMediaPath = value.startsWith("/") && !value.startsWith("//");
    const absoluteHttpUrl = /^https?:\/\//i.test(value);
    return (relativeMediaPath || absoluteHttpUrl) && (url.protocol === "http:" || url.protocol === "https:") && Boolean(url.hostname);
  } catch {
    return false;
  }
}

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
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadQueue, setUploadQueue] = useState<UploadEntry[]>([]);
  const [draggingFiles, setDraggingFiles] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState<"folder" | "item" | null>(null);
  const [slugEditorOpen, setSlugEditorOpen] = useState(false);
  const [slugAuto, setSlugAuto] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [page, setPage] = useState(1);
  const [mediaInputMode, setMediaInputMode] = useState<"upload" | "link">("upload");
  const pendingUploadsRef = useRef(new Set<string>());
  const uploadRequestsRef = useRef(new Map<string, XMLHttpRequest>());
  const cancelledQueueEntriesRef = useRef(new Set<string>());
  const uploadQueueRef = useRef<UploadEntry[]>([]);

  const load = useCallback(async () => {
    const response = await fetch(apiUrl("/api/admin/gallery/folders"), { credentials: "include" });
    if (!response.ok) throw new Error(await responseError(response, "Could not load gallery."));
    const loadedFolders = ((await response.json()) as { items: Folder[] }).items;
    setFolders(loadedFolders);
    const existingItemIds = new Set(loadedFolders.flatMap((value) => value.items.map((media) => media.id)));
    setSelectedItems((selected) => selected.filter((id) => existingItemIds.has(id)));
  }, []);

  useEffect(() => { void load().catch(() => setMsg("Could not load gallery.")); }, [load]);
  useEffect(() => {
    const currentIds = new Set(uploadQueue.map((entry) => entry.id));
    for (const entry of uploadQueueRef.current) {
      if (!currentIds.has(entry.id)) URL.revokeObjectURL(entry.previewUrl);
    }
    uploadQueueRef.current = uploadQueue;
  }, [uploadQueue]);
  useEffect(() => () => uploadQueueRef.current.forEach((entry) => URL.revokeObjectURL(entry.previewUrl)), []);

  function resetFolder() {
    setEditingFolder(null);
    setFolder(emptyFolder);
    setSlugEditorOpen(false);
    setSlugAuto(true);
    setFormOpen(null);
  }

  function resetItem() {
    setEditingItem(null);
    setItem(emptyItem);
    setUploadQueue([]);
    setFormOpen(null);
  }

  function editFolder(value: Folder) {
    setEditingItem(null);
    setEditingFolder(value.id);
    setSlugEditorOpen(false);
    setSlugAuto(true);
    setFolder({
      slug: value.slug,
      title: value.title,
      description: value.description,
      eventDate: value.eventDate ?? "",
      coverUrl: value.coverUrl,
      published: value.published,
      sortOrder: value.sortOrder,
    });
    setMsg(null);
    setFormOpen("folder");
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
      description: value.description ?? "",
      published: value.published,
      sortOrder: value.sortOrder,
    });
    setMediaInputMode(isManagedGalleryUrl(value.url) ? "upload" : "link");
    setMsg(null);
    setFormOpen("item");
  }

  function addFolder() {
    setEditingFolder(null);
    setEditingItem(null);
    setSlugEditorOpen(false);
    setSlugAuto(true);
    setFolder({
      ...emptyFolder,
      sortOrder: folders.reduce((highest, value) => Math.max(highest, value.sortOrder), 0) + 1,
    });
    setMsg(null);
    setFormOpen("folder");
  }

  function addItem() {
    setEditingItem(null);
    setEditingFolder(null);
    setItem({ ...emptyItem, folderId: selectedFolderId ?? (folders[0]?.id ?? "") });
    setUploadQueue([]);
    setMediaInputMode("upload");
    setSelectedItems([]);
    setMsg(null);
    setFormOpen("item");
  }

  async function cleanupPendingUploads(additionalUrls: string[] = []) {
    const urls = [...new Set([...pendingUploadsRef.current, ...additionalUrls])];
    if (!urls.length) return true;
    try {
      for (let index = 0; index < urls.length; index += 30) {
        const response = await fetch(apiUrl("/api/admin/gallery/uploads"), {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ urls: urls.slice(index, index + 30) }),
        });
        if (!response.ok) {
          setMsg(await responseError(response, "Could not remove temporary uploads."));
          return false;
        }
      }
      for (const url of urls) pendingUploadsRef.current.delete(url);
      return true;
    } catch {
      setMsg("Could not reach the server to remove temporary uploads.");
      return false;
    }
  }

  function closeForm(open: boolean) {
    if (!open && (saving || uploading)) return;
    if (!open) {
      setFormOpen(null);
      setMsg(null);
      void cleanupPendingUploads();
      resetFolder();
      resetItem();
    }
  }

  function validateGalleryFile(file: File) {
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    const kind = ["jpg", "jpeg", "png", "gif", "webp"].includes(extension)
      ? "image"
      : GALLERY_VIDEO_EXTENSIONS.includes(extension) ? "video" : null;
    if (!kind) throw new Error("Choose a JPG, PNG, GIF, or WebP photo, or an MP4 video.");
    const maxBytes = kind === "image" ? MAX_GALLERY_IMAGE_BYTES : MAX_GALLERY_VIDEO_BYTES;
    if (file.size > maxBytes) throw new Error(kind === "image" ? "Photos must be 10 MB or smaller." : "Videos must be 100 MB or smaller.");
    return kind as Item["kind"];
  }

  async function sendGalleryFile(file: File, onProgress: (progress: number) => void, onRequest?: (request: XMLHttpRequest) => void) {
    const body = new FormData();
    body.append("file", file);
    return new Promise<{ url: string; thumbUrl: string; mediaType: Item["kind"] }>((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open("POST", apiUrl("/api/admin/gallery/media-upload"));
      request.withCredentials = true;
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
      };
      request.onerror = () => reject(new Error("Could not reach the server to upload media."));
      request.onabort = () => reject(new Error("Upload canceled."));
      request.onload = () => {
        let result: { url?: string; thumbUrl?: string; mediaType?: Item["kind"]; error?: string } = {};
        try { result = JSON.parse(request.responseText) as typeof result; } catch { /* Response may be empty. */ }
        if (request.status < 200 || request.status >= 300 || !result.url || !result.mediaType) {
          reject(new Error(result.error ?? "Media upload failed."));
          return;
        }
        resolve({ url: result.url, thumbUrl: result.thumbUrl ?? "", mediaType: result.mediaType });
      };
      onRequest?.(request);
      request.send(body);
    });
  }

  async function uploadQueueFiles(files: FileList | File[]) {
    if (uploading || saving) return;
    const valid: Array<{ entry: UploadEntry; kind: Item["kind"] }> = [];
    const rejected: string[] = [];
    for (const file of Array.from(files)) {
      try {
        const kind = validateGalleryFile(file);
        const entry: UploadEntry = {
          id: crypto.randomUUID(),
          file,
          previewUrl: URL.createObjectURL(file),
          progress: 0,
          status: "queued",
          kind,
          caption: file.name,
          description: "",
        };
        valid.push({ entry, kind });
      } catch (error) {
        rejected.push(`${file.name}: ${error instanceof Error ? error.message : "Unsupported file."}`);
      }
    }
    if (!valid.length) {
      setMsg(rejected.join(" "));
      return;
    }
    setUploadQueue((current) => [...current, ...valid.map(({ entry }) => entry)]);
    setUploading(true);
    setMsg(rejected.length ? rejected.join(" ") : null);
    for (const { entry } of valid) {
      if (cancelledQueueEntriesRef.current.has(entry.id)) {
        cancelledQueueEntriesRef.current.delete(entry.id);
        continue;
      }
      setUploadQueue((current) => current.map((value) => value.id === entry.id ? { ...value, status: "uploading" } : value));
      try {
        const result = await sendGalleryFile(entry.file, (progress) => {
          setUploadQueue((current) => current.map((value) => value.id === entry.id ? { ...value, progress } : value));
        }, (request) => uploadRequestsRef.current.set(entry.id, request));
        pendingUploadsRef.current.add(result.url);
        if (result.thumbUrl) pendingUploadsRef.current.add(result.thumbUrl);
        setUploadQueue((current) => current.map((value) => value.id === entry.id
          ? { ...value, progress: 100, status: "ready", kind: result.mediaType, url: result.url, thumbUrl: result.thumbUrl }
          : value));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Media upload failed.";
        setUploadQueue((current) => current.map((value) => value.id === entry.id ? { ...value, status: "error", error: message } : value));
      } finally {
        uploadRequestsRef.current.delete(entry.id);
        cancelledQueueEntriesRef.current.delete(entry.id);
      }
    }
    setUploading(false);
  }

  function removeQueuedUpload(entry: UploadEntry) {
    const request = uploadRequestsRef.current.get(entry.id);
    if (request) request.abort();
    else cancelledQueueEntriesRef.current.add(entry.id);
    setUploadQueue((current) => current.filter((value) => value.id !== entry.id));
  }

  async function uploadMedia(file: File, target: "item" | "folder" | "thumbnail") {
    let kind: Item["kind"];
    try { kind = validateGalleryFile(file); } catch (error) {
      setMsg(error instanceof Error ? error.message : "Unsupported media file.");
      return;
    }
    const isImage = kind === "image";
    if (target === "folder" && !isImage) {
      setMsg("Folder covers must be image files.");
      return;
    }
    if (target === "thumbnail" && !isImage) {
      setMsg("Thumbnails must be image files.");
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    setMsg(null);
    try {
      const result = await sendGalleryFile(file, setUploadProgress);
      if (target === "folder" && result.mediaType !== "image") {
        throw new Error("Folder cover images must be image files.");
      }
      pendingUploadsRef.current.add(result.url);
      if (result.thumbUrl) pendingUploadsRef.current.add(result.thumbUrl);
      if (target === "folder") {
        setFolder((value) => ({ ...value, coverUrl: result.url! }));
      } else if (target === "thumbnail") {
        setItem((value) => ({ ...value, thumbUrl: result.thumbUrl || result.url }));
      } else {
        setItem((value) => ({
          ...value,
          kind: result.mediaType,
          url: result.url,
          thumbUrl: result.mediaType === "image" ? result.thumbUrl || result.url : value.thumbUrl,
        }));
      }
      setMsg("Upload complete. Save the form to add it to the gallery.");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not reach the server to upload media.";
      setMsg(message);
      throw cause instanceof Error ? cause : new Error(message);
    } finally {
      setUploading(false);
    }
  }

  async function uploadThumbnail(file: File) {
    await uploadMedia(file, "thumbnail");
  }

  async function saveFolder(event: FormEvent) {
    event.preventDefault();
    if (!folder.title.trim()) { setMsg("Enter a folder title."); return; }
    if (!folder.slug.trim()) { setMsg("Enter a folder URL slug."); return; }
    setSaving(true);
    setMsg(null);
    const previous = editingFolder ? folders.find((value) => value.id === editingFolder) : undefined;
    const replacedUrls = previous && previous.coverUrl !== folder.coverUrl && isManagedGalleryUrl(previous.coverUrl) ? [previous.coverUrl] : [];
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
      const cleaned = await cleanupPendingUploads(replacedUrls);
      resetFolder();
      await load();
      if (cleaned) setMsg(editingFolder ? "Folder updated." : "Folder created.");
    } catch {
      setMsg("Could not reach the server to save the folder.");
    } finally {
      setSaving(false);
    }
  }

  async function saveItem(event: FormEvent) {
    event.preventDefault();
    if (!item.folderId) { setMsg("Choose a gallery folder."); return; }
    if (!editingItem && uploadQueue.length) {
      if (uploadQueue.some((entry) => entry.status !== "ready")) {
        setMsg("Wait for all uploads to finish or remove files that failed.");
        return;
      }
      setSaving(true);
      setMsg(null);
      let savedCount = 0;
      try {
        const savedEntryIds = new Set<string>();
        for (const entry of uploadQueue) {
          if (!entry.url || !entry.kind) continue;
          const response = await fetch(apiUrl("/api/admin/gallery/items"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              folderId: item.folderId,
              kind: entry.kind,
              url: entry.url,
              thumbUrl: entry.thumbUrl ?? "",
              caption: entry.caption.trim(),
              description: entry.description.trim(),
              published: item.published,
            }),
          });
          if (!response.ok) {
            setUploadQueue((current) => current.filter((value) => !savedEntryIds.has(value.id)));
            setMsg(await responseError(response, `Could not save ${entry.file.name}. ${savedCount} earlier file(s) were saved.`));
            await load();
            return;
          }
          savedEntryIds.add(entry.id);
          savedCount += 1;
        }
        const cleaned = await cleanupPendingUploads();
        setUploadQueue([]);
        resetItem();
        await load();
        if (cleaned) setMsg(`${savedCount} media ${savedCount === 1 ? "item" : "items"} added.`);
      } catch {
        setMsg("Could not reach the server to save gallery media.");
      } finally {
        setSaving(false);
      }
      return;
    }
    if (!item.url.trim()) { setMsg("Upload a photo or video, or paste a media link."); return; }
    if (!isValidHttpUrl(item.url)) { setMsg("Enter a valid media URL or upload a file."); return; }
    if (item.thumbUrl && !isValidHttpUrl(item.thumbUrl)) { setMsg("Enter a valid thumbnail URL."); return; }
    setSaving(true);
    setMsg(null);
    const previous = editingItem ? allItems.find((value) => value.id === editingItem) : undefined;
    const replacedUrls = previous
      ? [previous.url !== item.url ? previous.url : "", previous.thumbUrl !== item.thumbUrl ? previous.thumbUrl : ""].filter((value) => value && isManagedGalleryUrl(value))
      : [];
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
      const cleaned = await cleanupPendingUploads(replacedUrls);
      resetItem();
      await load();
      if (cleaned) setMsg(editingItem ? "Media item updated." : "Media item added.");
    } catch {
      setMsg("Could not reach the server to save the media item.");
    } finally {
      setSaving(false);
    }
  }

  async function removeFolder(value: Folder) {
    if (!confirm(`Delete the folder "${value.title}"? This cannot be undone. Folders with photos or videos must be emptied first.`)) return;
    const photoCount = value.items.filter((media) => media.kind === "image").length;
    const videoCount = value.items.length - photoCount;
    if (value.items.length) {
      setMsg(photoCount
        ? `This folder has ${photoCount} photo${photoCount === 1 ? "" : "s"}${videoCount ? ` and ${videoCount} video${videoCount === 1 ? "" : "s"}` : ""}. Move or delete them first.`
        : `This folder has ${videoCount} video${videoCount === 1 ? "" : "s"}. Move or delete them first.`);
      return;
    }
    setMsg(null);
    try {
      const response = await fetch(apiUrl(`/api/admin/gallery/folders/${value.id}`), { method: "DELETE", credentials: "include" });
      if (!response.ok) {
        setMsg(await responseError(response, "Could not delete folder."));
        return;
      }
      const cleaned = await cleanupPendingUploads([value.coverUrl, ...value.items.flatMap((media) => [media.url, media.thumbUrl])].filter(isManagedGalleryUrl));
      await load();
      if (cleaned) setMsg("Folder and its media items deleted.");
    } catch {
      setMsg("Could not reach the server to delete the folder.");
    }
  }

  async function removeSelectedItems() {
    const selected = allItems.filter((value) => selectedItems.includes(value.id));
    const selectedPhotos = selected.filter((value) => value.kind === "image").length;
    const selectedVideos = selected.length - selectedPhotos;
    const deleteLabel = selectedVideos
      ? `${selected.length} item${selected.length === 1 ? "" : "s"} (${selectedPhotos} photos and ${selectedVideos} videos)`
      : `${selectedPhotos} photo${selectedPhotos === 1 ? "" : "s"}`;
    if (!selected.length || !confirm(`Delete ${deleteLabel}? This cannot be undone.`)) return;
    setMsg(null);
    try {
      const responses = await Promise.all(selectedItems.map((id) =>
        fetch(apiUrl(`/api/admin/gallery/items/${id}`), { method: "DELETE", credentials: "include" }),
      ));
      const failed = responses.filter((response) => !response.ok).length;
      let cleaned = true;
      if (failed < responses.length) {
        cleaned = await cleanupPendingUploads(selected.flatMap((value) => [value.url, value.thumbUrl]).filter(isManagedGalleryUrl));
      }
      await load();
      setSelectedItems([]);
      if (!cleaned) {
        const deletionMessage = failed ? `${failed} selected media item(s) could not be deleted.` : "Selected media items deleted.";
        setMsg(`${deletionMessage} Temporary media cleanup also failed.`);
      } else {
        setMsg(failed ? `${failed} selected media item(s) could not be deleted.` : "Selected media items deleted.");
      }
    } catch {
      await load().catch(() => undefined);
      setMsg("Could not reach the server to delete selected media.");
    }
  }

  async function removeItem(value: Item) {
    if (!confirm(`Delete this ${value.kind}? The uploaded media file will be removed too.`)) return;
    setMsg(null);
    try {
      const response = await fetch(apiUrl(`/api/admin/gallery/items/${value.id}`), { method: "DELETE", credentials: "include" });
      if (!response.ok) {
        setMsg(await responseError(response, "Could not delete media item."));
        return;
      }
      const cleaned = await cleanupPendingUploads([value.url, value.thumbUrl].filter(isManagedGalleryUrl));
      setSelectedItems((selected) => selected.filter((id) => id !== value.id));
      await load();
      if (cleaned) setMsg("Media item deleted.");
    } catch {
      setMsg("Could not reach the server to delete media item.");
    }
  }

  function toggleItem(id: string) {
    setSelectedItems((selected) => selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]);
  }

  const allItems = folders.flatMap((value) => value.items);
  const itemVideoEmbedUrl = item.kind === "video" ? getYouTubeEmbedUrl(item.url) : null;
  const selectedFolder = selectedFolderId ? folders.find((value) => value.id === selectedFolderId) : undefined;
  useEffect(() => {
    if (selectedFolderId && !folders.some((value) => value.id === selectedFolderId)) setSelectedFolderId(null);
  }, [folders, selectedFolderId]);
  const allSelected = Boolean(selectedFolder?.items.length && selectedFolder.items.every((media) => selectedItems.includes(media.id)));
  const query = search.trim().toLocaleLowerCase();
  const folderItems = (selectedFolder?.items ?? allItems).filter((media) => {
    const parent = folders.find((value) => value.id === media.folderId);
    const matchesSearch = !query || [media.caption, mediaFileName(media.url), media.kind, parent?.title ?? ""].some((value) => value.toLocaleLowerCase().includes(query));
    const matchesStatus = statusFilter === "all" || media.published === (statusFilter === "published");
    return matchesSearch && matchesStatus;
  });
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(folderItems.length / pageSize));
  const visibleItems = folderItems.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);

  return (
    <div className="max-w-5xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-white">Gallery</h1>
          <p className="mt-1 text-xs text-amber-200/60">{folders.length} folders · {allItems.filter((value) => value.kind === "image").length} {allItems.filter((value) => value.kind === "image").length === 1 ? "photo" : "photos"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={addFolder}><Plus className="size-4" aria-hidden /> Add folder</Button>
          {selectedFolder ? <Button type="button" onClick={addItem}><Plus className="size-4" aria-hidden /> Add photo</Button> : null}
        </div>
      </header>
      {msg && !formOpen ? <p role="status" className="text-sm text-amber-200/90">{msg}</p> : null}

      {!selectedFolder ? (
        folders.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {folders.map((value) => {
            const cover = value.items.length > 0
              ? value.coverUrl || value.items.find((media) => media.kind === "image" && media.published)?.url || ""
              : "";
            const count = value.items.length;
            return <article key={value.id} className="overflow-hidden rounded-xl border border-orange-900/40 bg-black/25">
              <button type="button" onClick={() => { setSelectedFolderId(value.id); setSearch(""); setPage(1); setSelectedItems([]); }} className="group block w-full text-left">
                <div className="relative aspect-square bg-stone-900">
                  {count > 0 && cover ? <img src={cover} alt="" className="size-full object-cover transition-transform group-hover:scale-[1.03]" loading="lazy" /> : <div className="flex size-full items-center justify-center"><ImagePlus className="size-10 text-orange-200/35" aria-hidden /></div>}
                  <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-1 text-xs text-amber-100">{count} {count === 1 ? "item" : "items"}</span>
                  <Tooltip><TooltipTrigger asChild><span tabIndex={0} aria-label={value.published ? "Published" : "Draft"} className={`absolute right-2 top-2 size-2.5 rounded-full ring-2 ring-black/50 ${value.published ? "bg-green-400" : "bg-stone-400"}`} /></TooltipTrigger><TooltipContent>{value.published ? "Published" : "Draft"}</TooltipContent></Tooltip>
                </div>
                <div className="p-3"><h2 className="line-clamp-2 min-h-12 font-medium text-white">{value.title}</h2><p className="mt-1 line-clamp-2 text-xs text-stone-400">{value.description}</p></div>
              </button>
              <div className="flex justify-end gap-1 border-t border-orange-900/30 p-2">
                <Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="sm" onClick={() => editFolder(value)} aria-label={`Edit folder ${value.title}`}><Pencil className="size-4" /><span className="sr-only">Edit</span></Button></TooltipTrigger><TooltipContent>Edit folder</TooltipContent></Tooltip>
                <Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="sm" onClick={() => void removeFolder(value)} aria-label={`Delete folder ${value.title}`}><Trash2 className="size-4" /><span className="sr-only">Delete</span></Button></TooltipTrigger><TooltipContent>Delete folder</TooltipContent></Tooltip>
              </div>
            </article>;
          })}
        </div> : <p className="rounded-lg border border-orange-900/35 bg-black/20 p-5 text-sm text-stone-400">No gallery folders yet. Add a folder to get started.</p>
      ) : <>
        <div className="flex flex-col items-start gap-1">
          <Button type="button" variant="ghost" onClick={() => { setSelectedFolderId(null); setSearch(""); setPage(1); setSelectedItems([]); }}><ArrowLeft className="size-4" /> All folders</Button>
          <h2 className="text-xl font-semibold text-white">{selectedFolder.title}</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,0.45fr)]">
          <Input aria-label="Search folder photos" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search photos…" className={fieldClass} />
          <select aria-label="Filter by publication status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as typeof statusFilter); setPage(1); }} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
            <option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-amber-100/80">{selectedItems.length} selected</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" disabled={!selectedFolder.items.length} onClick={() => setSelectedItems(allSelected ? [] : selectedFolder.items.map((media) => media.id))}>{allSelected ? "Clear selection" : "Select all"}</Button>
            <Button type="button" variant="destructive" disabled={!selectedItems.length} onClick={() => void removeSelectedItems()}><Trash2 className="size-4" /> Delete selected ({selectedItems.length})</Button>
          </div>
        </div>
        {visibleItems.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visibleItems.map((media) => {
            const fileName = mediaFileName(media.url);
            const youtubeVideo = media.kind === "video" && getYouTubeEmbedUrl(media.url);
            return <article key={media.id} className="group relative overflow-hidden rounded-xl border border-orange-900/40 bg-black/25">
              <div className="relative aspect-square bg-stone-900">
                {media.kind === "image"
                  ? <img src={media.thumbUrl || media.url} alt={media.caption || fileName} className="size-full object-cover" loading="lazy" />
                  : youtubeVideo
                    ? <div className="flex size-full items-center justify-center"><Video className="size-10 text-orange-200/60" aria-hidden /></div>
                    : <video src={media.url} poster={media.thumbUrl || undefined} preload="metadata" className="size-full object-cover" aria-label={`Video ${media.caption || fileName}`} />}
                <input type="checkbox" checked={selectedItems.includes(media.id)} onChange={() => toggleItem(media.id)} aria-label={`Select ${media.caption || fileName}`} className="absolute left-2 top-2 size-5 rounded border-white/80 bg-black/60 shadow" />
                <span className={`absolute right-2 top-2 rounded-full px-2 py-1 text-[10px] font-medium ${media.published ? "bg-green-950/85 text-green-300" : "bg-stone-900/85 text-stone-300"}`}>{media.published ? "Published" : "Draft"}</span>
                <span className="absolute bottom-2 right-2 rounded-full bg-black/70 p-1.5 text-amber-100" title={media.kind === "image" ? "Photo" : "Video"}>{media.kind === "image" ? <ImageIcon className="size-3.5" aria-hidden /> : <Video className="size-3.5" aria-hidden />}</span>
                <div className="absolute inset-x-2 bottom-2 left-2 flex justify-end gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <Button type="button" variant="secondary" size="icon" className="size-8 bg-black/75 text-white hover:bg-black" onClick={() => editItem(media)} aria-label={`Edit ${media.caption || fileName}`}><Pencil className="size-4" /></Button>
                  <Button type="button" variant="destructive" size="icon" className="size-8" onClick={() => void removeItem(media)} aria-label={`Delete ${media.caption || fileName}`}><Trash2 className="size-4" /></Button>
                </div>
              </div>
              <p className="truncate p-2 text-xs text-amber-100/90" title={media.caption || fileName}>{media.caption.trim() || fileName || "Untitled photo"}</p>
            </article>;
          })}
        </div> : selectedFolder.items.length ? <p className="rounded-lg border border-orange-900/35 bg-black/20 p-5 text-sm text-stone-400">No gallery items match these filters.</p> : <div className="flex flex-col items-start gap-3 rounded-lg border border-orange-900/35 bg-black/20 p-5 text-sm text-stone-400"><p>This folder is empty. Add photos to get started.</p><Button type="button" onClick={addItem}><Plus className="size-4" aria-hidden /> Add photos</Button></div>}
        {folderItems.length ? <nav className="flex items-center justify-between gap-4 text-sm text-stone-400" aria-label="Gallery pages">
          <span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, folderItems.length)} of {folderItems.length}</span>
          <div className="flex gap-2"><Button type="button" variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><span className="flex items-center px-2 text-stone-300">Page {page} of {pageCount}</span><Button type="button" variant="outline" size="sm" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>Next</Button></div>
        </nav> : null}
      </>}

      <Dialog open={formOpen === "folder"} onOpenChange={closeForm}>
        <DialogContent className="admin-modal max-h-[calc(100dvh-48px)] w-[calc(100vw-24px)] overflow-hidden border-orange-900/50 bg-[#21110c] p-4 text-amber-50 sm:max-w-2xl sm:p-6">
          <DialogHeader><DialogTitle className="text-left text-xl text-white">{editingFolder ? "Edit folder" : "Add folder"}</DialogTitle></DialogHeader>
          <form noValidate onSubmit={saveFolder} className="admin-modal-form">
            <div className="admin-modal-body space-y-4 overscroll-contain pr-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="gallery-folder-title">Folder title<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                  <Input id="gallery-folder-title" required value={folder.title} onChange={(event) => {
                    const title = event.target.value;
                    setFolder((value) => ({ ...value, title, ...(slugAuto ? { slug: folderSlug(title) } : {}) }));
                  }} className={fieldClass} />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
                    <span>Link: /gallery/{folder.slug || "your-link"}</span>
                    <button type="button" className="text-amber-200 underline underline-offset-2 hover:text-white" aria-expanded={slugEditorOpen} onClick={() => setSlugEditorOpen((open) => !open)}>
                      {slugEditorOpen ? "Hide link" : "Edit link"}
                    </button>
                  </div>
                  {slugEditorOpen ? <div className="space-y-2">
                    <Label htmlFor="gallery-folder-slug">URL slug</Label>
                    <Input id="gallery-folder-slug" required pattern="[a-z0-9-]+" value={folder.slug} onChange={(event) => {
                      setSlugAuto(false);
                      setFolder((value) => ({ ...value, slug: event.target.value }));
                    }} className={fieldClass} />
                  </div> : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gallery-event-date">Event date <span className="text-xs font-normal text-amber-200/70">(optional)</span></Label>
                  <Input id="gallery-event-date" type="date" value={folder.eventDate} onChange={(event) => setFolder((value) => ({ ...value, eventDate: event.target.value }))} className={fieldClass} />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="gallery-folder-order">Display order</Label>
                    <span className="text-[11px] text-stone-400">Higher numbers first for matching dates</span>
                  </div>
                  <Input id="gallery-folder-order" type="number" step="1" value={folder.sortOrder} onChange={(event) => setFolder((value) => ({ ...value, sortOrder: Number(event.target.value) || 0 }))} className={fieldClass} />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Cover image <span className="text-xs font-normal text-amber-200/70">(optional)</span></Label>
                  {editingFolder ? (() => {
                    const photos = folders.find((value) => value.id === editingFolder)?.items.filter((media) => media.kind === "image" && media.published) ?? [];
                    const usesFolderPhoto = photos.some((media) => media.url === folder.coverUrl);
                    return <select aria-label="Choose folder cover from its photos" value={usesFolderPhoto ? folder.coverUrl : folder.coverUrl ? "__uploaded__" : ""} onChange={(event) => { if (event.target.value !== "__uploaded__") setFolder((value) => ({ ...value, coverUrl: event.target.value })); }} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white">
                      <option value="">Automatic (first published photo)</option>
                      {folder.coverUrl && !usesFolderPhoto ? <option value="__uploaded__">Use uploaded cover</option> : null}
                      {photos.map((media) => <option key={media.id} value={media.url}>{media.caption.trim() || mediaFileName(media.url)}</option>)}
                    </select>;
                  })() : null}
                  <ImageUploadEditor accept="image/jpeg,image/png,image/gif,image/webp" disabled={uploading || saving} ariaLabel="Upload folder cover image" onFileReady={(file) => uploadMedia(file, "folder")} className={`${fieldClass} file:text-amber-100`} />
                  <p className="text-xs text-amber-200/70">JPG, PNG, GIF, or WebP · up to 10 MB</p>
                  {uploading ? <div className="space-y-1"><Progress value={uploadProgress} aria-label="Upload progress" /><p className="text-xs text-amber-200/70">{uploadProgress}% uploaded</p></div> : null}
                  {folder.coverUrl ? <img src={folder.coverUrl} alt="Folder cover preview" className="h-28 w-48 rounded-md object-cover" /> : null}
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="gallery-folder-description">Description</Label>
                    <span className="text-xs text-stone-400">{Math.min(folder.description.length, 160)} / 160</span>
                  </div>
                  <Textarea id="gallery-folder-description" maxLength={160} value={folder.description} onChange={(event) => setFolder((value) => ({ ...value, description: event.target.value }))} rows={3} className={fieldClass} />
                </div>
              </div>
              {msg ? <p role="alert" className="text-sm text-red-300">{msg}</p> : null}
            </div>
            <DialogFooter className="admin-modal-footer shrink-0 border-t border-orange-900/40 bg-[#21110c] pt-4">
              <Button type="button" variant="outline" onClick={() => closeForm(false)} disabled={saving || uploading}>Cancel</Button>
              <div className="flex flex-col items-start gap-1">
                <select aria-label="Folder status" value={folder.published ? "published" : "draft"} disabled={saving} onChange={(event) => setFolder((value) => ({ ...value, published: event.target.value === "published" }))} className="h-9 rounded-md border border-orange-900/50 bg-stone-900 px-3 text-sm text-white"><option value="draft">Save as draft</option><option value="published">Publish folder</option></select>
                <p className="max-w-52 text-[11px] leading-snug text-amber-200/70">Empty folders don’t show on the public site until they have a photo.</p>
              </div>
              <Button type="submit" disabled={saving || uploading}><Upload className="size-4" />{saving ? "Saving…" : editingFolder ? "Update folder" : folder.published ? "Publish folder" : "Save as draft"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={formOpen === "item"} onOpenChange={closeForm}>
        <DialogContent className="admin-modal h-[calc(100dvh-48px)] max-h-[calc(100dvh-48px)] w-[calc(100vw-24px)] overflow-hidden border-orange-900/50 bg-[#21110c] p-4 text-amber-50 sm:max-w-2xl sm:p-6">
          <DialogHeader><DialogTitle className="text-left text-xl text-white">{editingItem ? "Edit gallery media" : "Add gallery media"}</DialogTitle></DialogHeader>
          <form noValidate onSubmit={saveItem} className="admin-modal-form">
            <div className="admin-modal-body space-y-4 overscroll-contain pr-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label>Folder<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label><select required value={item.folderId} onChange={(event) => setItem((value) => ({ ...value, folderId: event.target.value }))} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white"><option value="">Select folder</option>{folders.map((value) => <option key={value.id} value={value.id}>{value.title}</option>)}</select></div>
                {editingItem ? <div className="space-y-2"><Label>Media type</Label><select value={item.kind} onChange={(event) => { setItem((value) => ({ ...value, kind: event.target.value as ItemForm["kind"], url: "" })); setMediaInputMode("upload"); }} className="h-10 w-full rounded-md border border-orange-900/50 bg-stone-900/80 px-3 text-white"><option value="image">Photo</option><option value="video">Video</option></select></div> : null}
                <div className="space-y-2 sm:col-span-2">
                  {editingItem ? <>
                    <Label>{item.kind === "image" ? "Photo" : "Video"}<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                    <div className="flex w-fit rounded-lg border border-orange-900/50 bg-stone-900/70 p-1" role="group" aria-label="Gallery media source">
                      <button type="button" onClick={() => setMediaInputMode("upload")} aria-pressed={mediaInputMode === "upload"} className={`rounded-md px-3 py-2 text-sm ${mediaInputMode === "upload" ? "bg-orange-700 text-white" : "text-amber-100/75"}`}>Replace file</button>
                      <button type="button" onClick={() => setMediaInputMode("link")} aria-pressed={mediaInputMode === "link"} className={`rounded-md px-3 py-2 text-sm ${mediaInputMode === "link" ? "bg-orange-700 text-white" : "text-amber-100/75"}`}>Paste a link</button>
                    </div>
                    {mediaInputMode === "upload" ? <ImageUploadEditor accept={item.kind === "image" ? "image/jpeg,image/png,image/gif,image/webp" : "video/mp4,.mp4"} disabled={uploading || saving} ariaLabel={`Replace gallery ${item.kind}`} onFileReady={(file) => uploadMedia(file, "item")} className={`${fieldClass} file:text-amber-100`} /> : <Input required type="url" value={item.url} onChange={(event) => setItem((value) => ({ ...value, url: event.target.value }))} placeholder="https://…" className={fieldClass} />}
                    <p className="text-xs text-amber-200/70">{item.kind === "image" ? "JPG, PNG, GIF, or WebP · up to 10 MB" : "MP4 only · up to 100 MB. For long videos, paste a YouTube link instead."}</p>
                    {uploading ? <div className="space-y-1"><Progress value={uploadProgress} aria-label="Upload progress" /><p className="text-xs text-amber-200/70">{uploadProgress}% uploaded</p></div> : null}
                    {item.url ? item.kind === "image" ? <img src={item.url} alt={item.description || item.caption || "Photo preview"} className="max-h-48 max-w-full rounded-md object-contain" /> : itemVideoEmbedUrl ? <iframe src={itemVideoEmbedUrl} title={item.description || item.caption || "YouTube video preview"} className="aspect-video w-full max-w-lg rounded-md" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /> : <video src={item.url} poster={item.thumbUrl || undefined} controls preload="metadata" className="max-h-56 max-w-full rounded-md" aria-label={item.description || item.caption || "Video preview"} /> : null}
                  </> : <>
                    <Label>Photos or videos<span className="ml-1 text-red-400" aria-hidden="true">*</span></Label>
                    <div className="flex w-fit rounded-lg border border-orange-900/50 bg-stone-900/70 p-1" role="group" aria-label="Gallery media source">
                      <button type="button" disabled={uploading || saving} onClick={() => { setMediaInputMode("upload"); setItem((value) => ({ ...value, url: "" })); }} aria-pressed={mediaInputMode === "upload"} className={`rounded-md px-3 py-2 text-sm disabled:opacity-50 ${mediaInputMode === "upload" ? "bg-orange-700 text-white" : "text-amber-100/75"}`}>Upload files</button>
                      <button type="button" disabled={uploading || saving || uploadQueue.length > 0} onClick={() => { setMediaInputMode("link"); setItem((value) => ({ ...value, kind: "video", url: "" })); }} aria-pressed={mediaInputMode === "link"} className={`rounded-md px-3 py-2 text-sm disabled:opacity-50 ${mediaInputMode === "link" ? "bg-orange-700 text-white" : "text-amber-100/75"}`}>Paste a YouTube link</button>
                    </div>
                    {mediaInputMode === "link" ? <div className="space-y-2 rounded-lg border border-orange-900/50 bg-black/20 p-4">
                      <Label htmlFor="gallery-video-link">YouTube video link</Label>
                      <Input id="gallery-video-link" required type="url" value={item.url} onChange={(event) => setItem((value) => ({ ...value, kind: "video", url: event.target.value }))} placeholder="https://www.youtube.com/watch?v=…" className={fieldClass} />
                      <p className="text-xs text-amber-200/70">Use this for long videos instead of uploading a large file.</p>
                    </div> : <div
                      onDragOver={(event) => { event.preventDefault(); if (!uploading && !saving) setDraggingFiles(true); }}
                      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDraggingFiles(false); }}
                      onDrop={(event) => { event.preventDefault(); setDraggingFiles(false); if (!uploading && !saving && event.dataTransfer.files.length) void uploadQueueFiles(event.dataTransfer.files); }}
                      className={`space-y-3 rounded-lg border border-dashed p-4 transition-colors ${draggingFiles ? "border-orange-400 bg-orange-950/30" : "border-orange-900/50 bg-black/20"}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-amber-100/80">Choose multiple files or drag and drop them here.</p>
                        <label className="inline-flex cursor-pointer items-center rounded-md bg-orange-700 px-3 py-2 text-sm text-white hover:bg-orange-600">
                          Select files
                          <input type="file" multiple accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,.mp4" disabled={uploading || saving} onChange={(event) => { if (event.currentTarget.files?.length) void uploadQueueFiles(event.currentTarget.files); event.currentTarget.value = ""; }} className="sr-only" />
                        </label>
                      </div>
                      <p className="text-xs text-amber-200/70">Photos: JPG, PNG, GIF, WebP · up to 10 MB each. Videos: MP4 only · up to 100 MB each. For long videos, paste a YouTube link instead. Photos are resized to 1600 px and optimized automatically.</p>
                      {uploadQueue.map((entry) => <div key={entry.id} className="grid gap-3 rounded-md border border-orange-900/30 bg-black/30 p-3 sm:grid-cols-[5rem_minmax(0,1fr)]">
                        {entry.kind === "image" ? <img src={entry.previewUrl} alt={entry.description || entry.caption || entry.file.name} className="size-20 rounded object-cover" /> : <video src={entry.previewUrl} muted preload="metadata" className="size-20 rounded bg-stone-800 object-cover" aria-label={`Video preview for ${entry.file.name}`} />}
                        <div className="min-w-0 space-y-2">
                          <div className="flex items-center justify-between gap-2"><p className="truncate text-sm text-white">{entry.file.name}</p><button type="button" disabled={saving} onClick={() => removeQueuedUpload(entry)} className="rounded p-1 text-amber-200 hover:bg-stone-800 disabled:opacity-50" aria-label={`Remove ${entry.file.name}`}><X className="size-4" aria-hidden /></button></div>
                          <div className="space-y-1"><Progress value={entry.progress} aria-label={`Upload progress for ${entry.file.name}`} /><p className="text-xs text-amber-200/70">{entry.status === "queued" ? "Waiting to upload…" : entry.status === "ready" ? "Upload complete" : entry.status === "error" ? "Upload failed" : `${entry.progress}% uploaded`}</p></div>
                          {entry.status === "error" ? <p role="alert" className="text-xs text-red-300">{entry.error}</p> : null}
                          <Input value={entry.caption} onChange={(event) => setUploadQueue((current) => current.map((value) => value.id === entry.id ? { ...value, caption: event.target.value } : value))} placeholder="Caption (optional)" aria-label={`Caption for ${entry.file.name}`} className={fieldClass} />
                          <Textarea value={entry.description} onChange={(event) => setUploadQueue((current) => current.map((value) => value.id === entry.id ? { ...value, description: event.target.value } : value))} placeholder="Description or accessibility text (optional)" aria-label={`Description for ${entry.file.name}`} rows={2} className={fieldClass} />
                        </div>
                      </div>)}
                    </div>}
                  </>}
                </div>
                {editingItem ? <>
                  <div className="space-y-2"><Label>Thumbnail (optional)</Label><Input type="url" value={item.thumbUrl} onChange={(event) => setItem((value) => ({ ...value, thumbUrl: event.target.value }))} placeholder="https://…" className={fieldClass} /><ImageUploadEditor accept="image/jpeg,image/png,image/gif,image/webp" disabled={uploading || saving} ariaLabel="Upload gallery thumbnail" onFileReady={uploadThumbnail} className={`${fieldClass} file:text-amber-100`} /><p className="text-xs text-amber-200/70">JPG, PNG, GIF, or WebP · up to 10 MB</p>{item.thumbUrl ? <img src={item.thumbUrl} alt={item.description || item.caption || "Thumbnail preview"} className="size-20 rounded-md object-cover" /> : null}</div>
                  <div className="space-y-2"><Label>Caption (optional)</Label><Input value={item.caption} onChange={(event) => setItem((value) => ({ ...value, caption: event.target.value }))} className={fieldClass} /></div>
                  <div className="space-y-2 sm:col-span-2"><Label>Description / accessibility text (optional)</Label><Textarea rows={3} value={item.description} onChange={(event) => setItem((value) => ({ ...value, description: event.target.value }))} className={fieldClass} /></div>
                </> : null}
              </div>
              {msg ? <p role="alert" className="text-sm text-red-300">{msg}</p> : null}
            </div>
            <DialogFooter className="admin-modal-footer shrink-0 border-t border-orange-900/40 bg-[#21110c] pt-4">
              <Button type="button" variant="outline" onClick={() => closeForm(false)} disabled={saving || uploading}>Cancel</Button>
              <select aria-label="Media status" value={item.published ? "published" : "draft"} disabled={saving} onChange={(event) => setItem((value) => ({ ...value, published: event.target.value === "published" }))} className="h-9 rounded-md border border-orange-900/50 bg-stone-900 px-3 text-sm text-white"><option value="draft">Save as draft</option><option value="published">Publish now</option></select>
              <Button type="submit" disabled={saving || uploading || folders.length === 0}><Upload className="size-4" />{saving ? "Saving…" : editingItem ? "Update media" : "Upload"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
