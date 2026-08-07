import { createFileRoute } from "@tanstack/react-router";

const GATEWAY = "https://ai.gateway.lovable.dev/v1/videos";
const BUCKET = "petra-videos";
const MODEL = "google/veo-3.1-lite";

type Json = Record<string, unknown>;

function json(body: Json, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function handle() {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return json({ error: "Missing LOVABLE_API_KEY" }, 500);

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const auth = { Authorization: `Bearer ${apiKey}` };

  // 1. Is a job already running? Poll it instead of starting another one.
  const { data: running } = await supabaseAdmin
    .from("video_prompts")
    .select("*")
    .eq("status", "generating")
    .order("started_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (running) {
    if (!running.job_id) {
      await supabaseAdmin
        .from("video_prompts")
        .update({ status: "failed", error: "Missing job id", finished_at: new Date().toISOString() })
        .eq("id", running.id);
      return json({ status: "reset" });
    }

    const jobRes = await fetch(`${GATEWAY}/${running.job_id}`, { headers: auth });
    const job = (await jobRes.json()) as {
      status?: string;
      progress?: number;
      error?: { message?: string };
    };

    if (!jobRes.ok) {
      return json({ status: "poll_failed", detail: job }, 502);
    }

    if (job.status === "failed") {
      await supabaseAdmin
        .from("video_prompts")
        .update({
          status: "failed",
          error: job.error?.message ?? "Generation failed",
          finished_at: new Date().toISOString(),
        })
        .eq("id", running.id);
      return json({ status: "failed", prompt_id: running.id });
    }

    if (job.status !== "completed") {
      return json({ status: "in_progress", progress: job.progress ?? 0, prompt_id: running.id });
    }

    // Completed — download the MP4 and keep our own copy (gateway links expire).
    const contentRes = await fetch(`${GATEWAY}/${running.job_id}/content`, { headers: auth });
    if (!contentRes.ok) {
      return json({ status: "download_failed", detail: await contentRes.text() }, 502);
    }
    const bytes = new Uint8Array(await contentRes.arrayBuffer());
    const path = `clips/${running.job_id}.mp4`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(path, bytes, { contentType: "video/mp4", upsert: true });
    if (uploadError) return json({ status: "upload_failed", detail: uploadError.message }, 500);

    await supabaseAdmin.from("generated_videos").insert({
      prompt_id: running.id,
      prompt: running.prompt,
      video_url: path,
      seconds: 8,
    });
    await supabaseAdmin
      .from("video_prompts")
      .update({ status: "done", finished_at: new Date().toISOString() })
      .eq("id", running.id);

    return json({ status: "completed", path });
  }

  // 2. Nothing running — take the next prompt off the queue.
  const { data: next } = await supabaseAdmin
    .from("video_prompts")
    .select("*")
    .eq("status", "queued")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!next) return json({ status: "idle" });

  const createRes = await fetch(GATEWAY, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      prompt: next.prompt,
      seconds: "8",
      size: "1280x720",
    }),
  });
  const created = (await createRes.json()) as { id?: string; message?: string };

  if (!createRes.ok || !created.id) {
    await supabaseAdmin
      .from("video_prompts")
      .update({
        status: "failed",
        error: created.message ?? `Gateway error ${createRes.status}`,
        finished_at: new Date().toISOString(),
      })
      .eq("id", next.id);
    return json({ status: "create_failed", detail: created }, createRes.status || 502);
  }

  await supabaseAdmin
    .from("video_prompts")
    .update({ status: "generating", job_id: created.id, started_at: new Date().toISOString() })
    .eq("id", next.id);

  return json({ status: "started", prompt_id: next.id, job_id: created.id });
}

export const Route = createFileRoute("/api/public/hooks/generate-video")({
  server: {
    handlers: {
      POST: handle,
      GET: handle,
    },
  },
});
