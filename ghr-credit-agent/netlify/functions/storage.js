// netlify/functions/storage.js
//
// Minimal key-value store backed by Netlify Blobs, mirroring the
// window.storage.get/set/delete/list interface used by the app.
// Requires the @netlify/blobs package (installed automatically by
// Netlify's build image when this function is deployed with Netlify's
// standard build — no separate provisioning needed).
//
// Note on the "shared" flag: this app uses shared:true for every account
// record (email -> {pin, analysis, ...}), which is appropriate here because
// accounts need to be looked up by email regardless of which browser/device
// is asking — there's no separate per-visitor bucket to keep it in. All
// records live in one Netlify Blobs store called "ghr-storage".

import { getStore } from "@netlify/blobs";

const STORE_NAME = "ghr-storage";

export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  let body;
  try {
    body = await req.json();
  } catch (_) {
    return new Response(JSON.stringify({ error: "Invalid JSON body." }), { status: 400 });
  }

  const { action, key, value } = body || {};
  if (!key) {
    return new Response(JSON.stringify({ error: "Missing key." }), { status: 400 });
  }

  const store = getStore(STORE_NAME);

  try {
    if (action === "get") {
      const val = await store.get(key);
      if (val == null) return new Response(null, { status: 404 });
      return new Response(JSON.stringify({ key, value: val }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (action === "set") {
      await store.set(key, value);
      return new Response(JSON.stringify({ key, value }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (action === "delete") {
      await store.delete(key);
      return new Response(JSON.stringify({ key, deleted: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (action === "list") {
      const { blobs } = await store.list({ prefix: key || "" });
      return new Response(JSON.stringify({ keys: blobs.map((b) => b.key) }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action." }), { status: 400 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || "Storage error." }), { status: 500 });
  }
};
