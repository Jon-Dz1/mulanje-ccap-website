import { spawn } from "node:child_process";
import { unlink } from "node:fs/promises";
import sharp from "sharp";

type ImageOptions = {
  width: number;
  height: number;
  quality: number;
  fit?: "cover" | "inside";
};

function runFfmpeg(executable: string | null, args: string[], errorMessage: string) {
  if (!executable) return Promise.reject(new Error("FFmpeg is unavailable"));
  return new Promise<void>((resolve, reject) => {
    const process = spawn(executable, args, { stdio: "ignore" });
    process.once("error", reject);
    process.once("exit", (code) => code === 0 ? resolve() : reject(new Error(`${errorMessage} (FFmpeg exited with ${code})`)));
  });
}

export async function optimizeImage(source: string, destination: string, options: ImageOptions) {
  return sharp(source, { animated: true, limitInputPixels: 100_000_000 })
    .rotate()
    .resize(options.width, options.height, {
      fit: options.fit ?? "inside",
      withoutEnlargement: true,
      position: "attention",
    })
    .webp({ quality: options.quality, effort: 4, smartSubsample: true })
    .toFile(destination);
}

export async function transcodeVideo(
  source: string,
  destination: string,
  executable: string | null,
  height: 480 | 720 | 1080,
) {
  const crf = height === 1080 ? "24" : height === 720 ? "27" : "30";
  await runFfmpeg(executable, [
    "-y", "-i", source,
    "-vf", `scale=-2:min(${height}\\,ih)`,
    "-c:v", "libx264", "-profile:v", "main", "-level", "4.0", "-pix_fmt", "yuv420p",
    "-preset", "veryfast", "-crf", crf,
    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart",
    destination,
  ], "The video could not be optimized");
}

export async function transcodeAudio(source: string, destination: string, executable: string | null) {
  await runFfmpeg(executable, [
    "-y", "-i", source, "-vn",
    "-c:a", "libmp3lame", "-b:a", "128k", "-ar", "44100", "-ac", "2",
    destination,
  ], "The audio could not be optimized");
}

export async function createVideoPoster(source: string, destination: string, executable: string | null) {
  const temporary = `${destination}.png`;
  try {
    await runFfmpeg(executable, [
      "-y", "-i", source, "-frames:v", "1",
      "-vf", "scale=960:720:force_original_aspect_ratio=decrease",
      "-f", "image2", temporary,
    ], "A video preview could not be created");
    await optimizeImage(temporary, destination, { width: 960, height: 720, quality: 78 });
  } finally {
    await unlink(temporary).catch(() => undefined);
  }
}
