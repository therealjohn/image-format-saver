import { FORMATS, buildFilename } from "./lib.js";

const PARENT_ID = "image-format-saver";
const OFFSCREEN_PATH = "offscreen.html";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: PARENT_ID,
      title: "Save image as...",
      contexts: ["image"],
    });
    for (const [key, fmt] of Object.entries(FORMATS)) {
      chrome.contextMenus.create({
        id: `${PARENT_ID}:${key}`,
        parentId: PARENT_ID,
        title: `Save as ${fmt.title}`,
        contexts: ["image"],
      });
    }
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const [parent, key] = String(info.menuItemId).split(":");
  if (parent !== PARENT_ID || !FORMATS[key] || !info.srcUrl) return;
  saveAs(info.srcUrl, FORMATS[key], tab, info.frameId).catch((err) => {
    console.error("Image Format Saver failed:", err);
    notifyError(tab, info.frameId, err);
  });
});

async function saveAs(srcUrl, fmt, tab, frameId) {
  await ensureOffscreen();

  let result = await chrome.runtime.sendMessage({
    target: "offscreen",
    type: "convert",
    src: srcUrl,
    mime: fmt.mime,
  });

  // Some images only load with page context (blob: URLs, cookie/referrer-gated hosts).
  if (!result?.ok && tab?.id !== undefined) {
    const dataUrl = await fetchInPage(tab.id, frameId, srcUrl);
    if (dataUrl) {
      result = await chrome.runtime.sendMessage({
        target: "offscreen",
        type: "convert",
        src: dataUrl,
        mime: fmt.mime,
      });
    }
  }

  if (!result?.ok) throw new Error(result?.error || "Could not convert image");

  await chrome.downloads.download({
    url: result.dataUrl,
    filename: buildFilename(srcUrl, fmt.ext),
    saveAs: true,
  });
}

let creating;
async function ensureOffscreen() {
  const url = chrome.runtime.getURL(OFFSCREEN_PATH);
  const existing = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
    documentUrls: [url],
  });
  if (existing.length) return;
  if (!creating) {
    creating = chrome.offscreen
      .createDocument({
        url: OFFSCREEN_PATH,
        reasons: ["BLOBS"],
        justification: "Decode and re-encode images with canvas",
      })
      .finally(() => {
        creating = undefined;
      });
  }
  await creating;
}

async function fetchInPage(tabId, frameId, src) {
  try {
    const [injection] = await chrome.scripting.executeScript({
      target: frameId ? { tabId, frameIds: [frameId] } : { tabId },
      args: [src],
      func: async (url) => {
        try {
          const res = await fetch(url, { credentials: "include" });
          if (!res.ok) return null;
          const blob = await res.blob();
          return await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
          });
        } catch {
          return null;
        }
      },
    });
    return injection?.result || null;
  } catch {
    return null;
  }
}

function notifyError(tab, frameId, err) {
  if (tab?.id === undefined) return;
  chrome.scripting
    .executeScript({
      target: { tabId: tab.id },
      args: [String(err?.message || err)],
      func: (msg) => alert(`Image Format Saver: ${msg}`),
    })
    .catch(() => {});
}
