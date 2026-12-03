import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";

type ImageSource = {
  file: File;
  url: string;
  width: number;
  height: number;
};

type Pan = { x: number; y: number };

type ImageUploadEditorProps = {
  accept: string;
  aspectRatio?: number;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
  onFileReady: (file: File) => void | Promise<void>;
};

const OUTPUT_WIDTH = 1600;
const OUTPUT_HEIGHT = 1200;
const MIN_PAN_RANGE = 0.12;

export default function ImageUploadEditor({ accept, aspectRatio = 4 / 3, ariaLabel, className, disabled, onFileReady }: ImageUploadEditorProps) {
  const [source, setSource] = useState<ImageSource | null>(null);
  const [editing, setEditing] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Pan>({ x: 0, y: 0 });
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; x: number; y: number; pan: Pan } | null>(null);

  useLayoutEffect(() => {
    if (!source || !viewportRef.current) return;
    const viewport = viewportRef.current;
    const measure = () => {
      const { width, height } = viewport.getBoundingClientRect();
      if (width > 0 && height > 0) setViewportSize({ width, height });
    };
    measure();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [source, editing]);

  useEffect(() => {
    if (!source) return;
    return () => URL.revokeObjectURL(source.url);
  }, [source]);

  const openFile = (file: File) => {
    setError(null);
    setEditing(false);
    if (!file.type.startsWith("image/")) {
      setProcessing(true);
      void Promise.resolve()
        .then(() => onFileReady(file))
        .catch((cause: unknown) => {
          setError(cause instanceof Error ? cause.message : "The file could not be uploaded.");
        })
        .finally(() => setProcessing(false));
      return;
    }

    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      setError(null);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setViewportSize({ width: 0, height: 0 });
      setSource({ file, url, width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      setError("This image could not be opened. Try a different image file.");
    };
    image.src = url;
  };

  const uploadOriginal = async () => {
    if (!source) return;
    setProcessing(true);
    setError(null);
    try {
      await onFileReady(source.file);
      setSource(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The image could not be uploaded.");
    } finally {
      setProcessing(false);
    }
  };

  const coverScale = source && viewportSize.width && viewportSize.height
    ? Math.max(viewportSize.width / source.width, viewportSize.height / source.height)
    : 0;
  const imageWidth = source ? source.width * coverScale * zoom : 0;
  const imageHeight = source ? source.height * coverScale * zoom : 0;
  const maxPanX = Math.max(0, (imageWidth - viewportSize.width) / 2);
  const maxPanY = Math.max(0, (imageHeight - viewportSize.height) / 2);
  const imageLeft = (viewportSize.width - imageWidth) / 2 + pan.x * maxPanX;
  const imageTop = (viewportSize.height - imageHeight) / 2 + pan.y * maxPanY;

  const ensurePanRange = (axis: keyof Pan) => {
    const viewportLength = axis === "x" ? viewportSize.width : viewportSize.height;
    const imageLength = axis === "x" ? imageWidth : imageHeight;
    const currentRange = axis === "x" ? maxPanX : maxPanY;
    const desiredRange = viewportLength * MIN_PAN_RANGE;
    if (!viewportLength || !imageLength || currentRange >= desiredRange) return currentRange;

    const nextZoom = Math.min(3, zoom * (viewportLength + desiredRange * 2) / imageLength);
    setZoom((current) => Math.max(current, nextZoom));
    return Math.max(0, (imageLength * nextZoom / zoom - viewportLength) / 2);
  };

  const changePan = (axis: keyof Pan, value: number) => {
    ensurePanRange(axis);
    setPan((current) => ({ ...current, [axis]: value }));
  };

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!source) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, pan };
  };

  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - drag.x;
    const deltaY = event.clientY - drag.y;
    const panRangeX = deltaX ? ensurePanRange("x") : maxPanX;
    const panRangeY = deltaY ? ensurePanRange("y") : maxPanY;
    setPan({
      x: panRangeX ? Math.max(-1, Math.min(1, drag.pan.x + deltaX / panRangeX)) : 0,
      y: panRangeY ? Math.max(-1, Math.min(1, drag.pan.y + deltaY / panRangeY)) : 0,
    });
  };

  const cropAndUpload = async () => {
    if (!source || !coverScale || !viewportSize.width || !viewportSize.height) return;
    setProcessing(true);
    setError(null);
    try {
      const scale = coverScale * zoom;
      const cropX = -imageLeft / scale;
      const cropY = -imageTop / scale;
      const cropWidth = viewportSize.width / scale;
      const cropHeight = viewportSize.height / scale;
      const outputScale = Math.min(OUTPUT_WIDTH / cropWidth, OUTPUT_HEIGHT / cropHeight);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(cropWidth * outputScale);
      canvas.height = Math.round(cropHeight * outputScale);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image editing is not supported in this browser.");

      const image = new Image();
      image.src = source.url;
      await image.decode();
      context.drawImage(image, cropX, cropY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error("The edited image could not be created.")), "image/jpeg", 0.92);
      });
      const name = source.file.name.replace(/\.[^.]+$/, "") || "edited-image";
      const editedFile = new File([blob], `${name}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
      await onFileReady(editedFile);
      setSource(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The image could not be edited.");
    } finally {
      setProcessing(false);
    }
  };

  return <>
    <Input
      type="file"
      accept={accept}
      disabled={disabled || processing}
      aria-label={ariaLabel}
      className={className}
      onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) openFile(file);
      }}
    />
    {error && !source ? <p role="alert" className="text-sm text-red-300">{error}</p> : null}
    <Dialog open={!!source} onOpenChange={(open) => { if (!open && !processing) { setSource(null); setEditing(false); setError(null); } }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-orange-900/50 bg-stone-950 text-white sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit image before upload" : "Upload image"}</DialogTitle>
          <DialogDescription className="text-amber-100/70">
            {editing
              ? "Drag to reposition, then adjust the zoom. Position controls zoom in automatically when needed. The preview shows exactly what will be uploaded."
              : "Images are automatically resized and compressed before saving. Crop the image if needed, or upload it without editing."}
          </DialogDescription>
        </DialogHeader>
        {editing ? <>
          <div
            ref={viewportRef}
            className="relative mx-auto w-full max-w-xl touch-none cursor-move overflow-hidden rounded-md border border-orange-900/50 bg-black"
            style={{ aspectRatio }}
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={(event) => { if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null; }}
            onLostPointerCapture={() => { dragRef.current = null; }}
            onPointerCancel={() => { dragRef.current = null; }}
          >
            {source ? <img
              src={source.url}
              alt="Image crop preview"
              draggable={false}
              className="pointer-events-none absolute max-w-none select-none"
              style={{ width: imageWidth || "100%", height: imageHeight || "100%", left: imageLeft, top: imageTop, objectFit: "cover" }}
              onError={() => setError("The selected image preview could not be displayed. Please try a different image.")}
            /> : null}
          </div>
          <div className="grid grid-cols-[auto_1fr_auto_auto_auto] items-center gap-3 text-sm text-amber-100/90">
            <span>Zoom</span>
            <input
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              aria-label="Image zoom"
              className="accent-orange-500"
            />
            <span className="min-w-10 text-right">{Math.round(zoom * 100)}%</span>
            <Button type="button" variant="outline" size="sm" disabled={zoom <= 1} aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(1, value - 0.25))}>−</Button>
            <Button type="button" variant="outline" size="sm" disabled={zoom >= 3} aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(3, value + 0.25))}>+</Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid grid-cols-[auto_1fr] items-center gap-3 text-sm text-amber-100/90">
              <span>Horizontal position</span>
              <input type="range" min="-1" max="1" step="0.01" value={pan.x} onChange={(event) => changePan("x", Number(event.target.value))} aria-label="Horizontal image position" className="accent-orange-500" />
            </label>
            <label className="grid grid-cols-[auto_1fr] items-center gap-3 text-sm text-amber-100/90">
              <span>Vertical position</span>
              <input type="range" min="-1" max="1" step="0.01" value={pan.y} onChange={(event) => changePan("y", Number(event.target.value))} aria-label="Vertical image position" className="accent-orange-500" />
            </label>
          </div>
          <div className="flex justify-end">
            <Button type="button" variant="outline" size="sm" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}>
              Reset crop
            </Button>
          </div>
          <p className="text-xs text-amber-200/60">The edited crop is converted to an optimized WebP image when saved.</p>
          {error ? <p role="alert" className="text-sm text-red-300">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={processing} onClick={() => { setEditing(false); setError(null); }}>Back</Button>
            <Button type="button" disabled={processing || !viewportSize.width} className="bg-orange-600 text-white hover:bg-orange-500" onClick={() => void cropAndUpload()}>
              {processing ? "Uploading image..." : "Upload edited image"}
            </Button>
          </DialogFooter>
        </> : <>
          {source ? <img src={source.url} alt="Selected image preview" className="mx-auto max-h-[55vh] max-w-full rounded-md object-contain" /> : null}
          {error ? <p role="alert" className="text-sm text-red-300">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={processing} onClick={() => { setSource(null); setError(null); }}>Cancel</Button>
            <Button type="button" variant="outline" disabled={processing} onClick={() => { setEditing(true); setError(null); }}>
              Edit image
            </Button>
            <Button type="button" disabled={processing} className="bg-orange-600 text-white hover:bg-orange-500" onClick={() => void uploadOriginal()}>
              {processing ? "Uploading image..." : "Upload without editing"}
            </Button>
          </DialogFooter>
        </>}
      </DialogContent>
    </Dialog>
  </>;
}
