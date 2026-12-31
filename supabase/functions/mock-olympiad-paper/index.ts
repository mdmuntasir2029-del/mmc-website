// Mock Olympiad: signs a link to a category's question paper, but only
// for a student who has started that exam, on the device that holds it
// (C4 in the dry-run plan). The paper's storage folder has no public read
// rule, so this is the only way a visitor gets the paper. Deploy with:
//   supabase functions deploy mock-olympiad-paper --project-ref <ref>
//
// The check itself is get_mock_olympiad_paper_access() in schema.sql,
// called as the visitor (their key, their address forwarded) so wrong
// access codes count toward the same guess limit as every other lookup.
// The link is then signed with the service role and expires at the close.

import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json(405, { error: "Use POST." });

  let body: { olympiadId?: unknown; accessCode?: unknown; deviceId?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Bad request." });
  }
  const { olympiadId, accessCode, deviceId } = body;
  if (typeof olympiadId !== "string" || typeof accessCode !== "string") {
    return json(400, { error: "Bad request." });
  }

  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const forwardedFor = req.headers.get("x-forwarded-for") ?? "";
  const asVisitor = createClient(url, anonKey, {
    global: { headers: forwardedFor ? { "x-forwarded-for": forwardedFor } : {} },
    auth: { persistSession: false },
  });
  const { data, error } = await asVisitor.rpc("get_mock_olympiad_paper_access", {
    p_olympiad_id: olympiadId,
    p_access_code: accessCode,
    p_device_id: typeof deviceId === "string" ? deviceId : null,
  });
  if (error) return json(403, { error: error.message, hint: error.hint ?? null });
  const row = (data as { pdf_path: string; seconds_left: number }[] | null)?.[0];
  if (!row) return json(403, { error: "No question paper available." });

  const service = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data: signed, error: signError } = await service.storage
    .from("mmc-files")
    .createSignedUrl(row.pdf_path, row.seconds_left);
  if (signError || !signed) return json(500, { error: "Could not prepare the question paper. Please try again." });
  return json(200, { url: signed.signedUrl });
});
