export const FORMATS = {
  png: { title: "PNG", mime: "image/png", ext: "png" },
  jpg: { title: "JPG", mime: "image/jpeg", ext: "jpg" },
  webp: { title: "WebP", mime: "image/webp", ext: "webp" },
};

const MAX_BASENAME = 120;

export function buildFilename(srcUrl, ext) {
  let base = "";
  try {
    const url = new URL(srcUrl);
    if (url.protocol === "http:" || url.protocol === "https:" || url.protocol === "file:") {
      const last = url.pathname.split("/").filter(Boolean).pop() || "";
      base = decodeURIComponent(last);
    }
  } catch {
    // Not a parseable URL; fall back to the default name.
  }
  base = base.replace(/\.[a-z0-9]{1,5}$/i, "");
  base = base.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").replace(/^[.\s]+|[.\s]+$/g, "");
  if (!base) base = "image";
  if (base.length > MAX_BASENAME) base = base.slice(0, MAX_BASENAME);
  return `${base}.${ext}`;
}
