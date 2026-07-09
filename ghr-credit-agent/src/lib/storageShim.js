// This file replaces the `window.storage` API that only exists inside
// Claude.ai Artifacts. Outside of Claude.ai, there is no such browser API —
// so we recreate the same get/set/delete interface here, backed by a
// Netlify Function (netlify/functions/storage.js) which uses Netlify Blobs
// for actual persistence. The App component's code is unchanged: it still
// calls window.storage.get/set/delete exactly as before.

async function call(action, key, value, shared) {
  const res = await fetch("/.netlify/functions/storage", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, key, value, shared }),
  });
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error("Storage request failed (" + res.status + ")");
  }
  const data = await res.json();
  return data;
}

window.storage = {
  get: (key, shared = false) => call("get", key, undefined, shared),
  set: (key, value, shared = false) => call("set", key, value, shared),
  delete: (key, shared = false) => call("delete", key, undefined, shared),
  list: (prefix, shared = false) => call("list", prefix, undefined, shared),
};
