// netlify/functions/analyze.js
//
// Server-side proxy to your Pipedream workflow, which in turn calls the
// Anthropic API. Your Anthropic API key lives in Pipedream — not here, and
// never in the browser. This function just forwards the request and passes
// the response straight back to the frontend.
//
// Required Netlify environment variable:
//   PIPEDREAM_ENDPOINT_URL   — the HTTP trigger URL for your Pipedream workflow
//
// Optional Netlify environment variable:
//   PIPEDREAM_API_KEY        — sent as a Bearer token if your Pipedream HTTP
//                               trigger requires auth (leave unset if it doesn't)

export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const endpoint = process.env.PIPEDREAM_ENDPOINT_URL;
  if (!endpoint) {
    return new Response(
      JSON.stringify({ error: { message: "PIPEDREAM_ENDPOINT_URL is not configured on the server." } }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  let body;
  try {
    body = await req.json();
  } catch (_) {
    return new Response(JSON.stringify({ error: { message: "Invalid JSON body." } }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { system, messages } = body || {};
  if (!messages) {
    return new Response(JSON.stringify({ error: { message: "Missing messages." } }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const headers = { "Content-Type": "application/json" };
    if (process.env.PIPEDREAM_API_KEY) {
      headers["Authorization"] = "Bearer " + process.env.PIPEDREAM_API_KEY;
    }

    const pdRes = await fetch(endpoint, {
      method: "POST",
      headers,
      // Model and max_tokens are fixed here rather than taken from the
      // client, so a modified frontend request can't call a different
      // model or run up an unexpectedly large bill. Adjust these to match
      // whatever your Pipedream workflow expects as input.
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 8192,
        system,
        messages,
      }),
    });

    const raw = await pdRes.text();

    // Guardrail for the exact issue you were debugging: if Pipedream (or a
    // proxy in front of it) returns an HTML error page instead of JSON —
    // e.g. an auth redirect or a Pipedream error screen — surface that
    // clearly instead of silently forwarding broken HTML to the frontend,
    // where it would otherwise fail deep inside the JSON parser with a
    // confusing error.
    const looksLikeHtml = raw.trim().startsWith("<");
    if (looksLikeHtml) {
      return new Response(
        JSON.stringify({
          error: {
            message:
              "Pipedream returned an HTML page instead of JSON. This usually means the endpoint URL is wrong, the workflow isn't deployed, or it hit an auth/redirect step. First 300 chars: " +
              raw.slice(0, 300),
          },
        }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(raw, {
      status: pdRes.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: { message: err.message || "Upstream request failed." } }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }
};

