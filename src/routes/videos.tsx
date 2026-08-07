import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export const Route = createFileRoute("/videos")({
  head: () => ({
    meta: [
      { title: "Petra Video Studio — AI Clips of Jordan's Rose City" },
      {
        name: "description",
        content:
          "Queue a prompt and an automated agent generates a short cinematic video of Petra every hour. Watch the gallery of AI-made clips.",
      },
      { property: "og:title", content: "Petra Video Studio — AI Clips of Jordan's Rose City" },
      {
        property: "og:description",
        content: "A scheduled agent turns your prompts into short cinematic Petra videos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VideosPage;
});

type Prompt = {
  id: string;
  prompt: string;
  status: string;
  error: string | null;
  created_at: string;
};

type Clip = {
  id: string;
  prompt: string;
  video_url: string;
  created_at: string;
};

const statusStyles: Record<string, string> = {
  queued: "bg-muted text-muted-foreground",
  generating: "bg-accent text-accent-foreground",
  done: "bg-primary/15 text-primary",
  failed: "bg-destructive/15 text-destructive",
};

function VideosPage() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [clips, setClips] = useState<(Clip & { src: string })[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [{ data: p }, { data: v }] = await Promise.all([
      supabase
        .from("video_prompts")
        .select("id, prompt, status, error, created_at")
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("generated_videos")
        .select("id, prompt, video_url, created_at")
        .order("created_at", { ascending: false })
        .limit(12),
    ]);
    setPrompts((p as Prompt[]) ?? []);

    const rows = (v as Clip[]) ?? [];
    const signed = await Promise.all(
      rows.map(async (row) => {
        const { data } = await supabase.storage
          .from("petra-videos")
          .createSignedUrl(row.video_url, 3600);
        return { ...row, src: data?.signedUrl ?? "" };
      }),
    );
    setClips(signed.filter((c) => c.src));
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 20000);
    return () => clearInterval(timer);
  }, [load]);

  async function addPrompt() {
    const text = draft.trim();
    if (text.length < 8) {
      toast.error("Describe the shot in a bit more detail.");
      return;
    }
    const { error } = await supabase.from("video_prompts").insert({ prompt: text });
    if (error) {
      toast.error(error.message);
      return;
    }
    setDraft("");
    toast.success("Added to the queue.");
    void load();
  }

  async function runNow() {
    setBusy(true);
    try {
      const res = await fetch("/api/public/hooks/generate-video", { method: "POST" });
      const body = (await res.json()) as { status?: string; detail?: unknown };
      if (!res.ok) {
        toast.error(`Agent error: ${JSON.stringify(body.detail ?? body)}`);
      } else if (body.status === "idle") {
        toast("Queue is empty — add a prompt first.");
      } else if (body.status === "in_progress") {
        toast("A clip is still rendering. Check back in a minute.");
      } else if (body.status === "completed") {
        toast.success("A new video is ready.");
      } else {
        toast.success("Generation started — this takes 1–3 minutes.");
      }
      void load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-sand">
      <header className="border-b border-border/60 bg-foreground/95 py-16 text-background">
        <div className="mx-auto max-w-5xl px-6">
          <Link to="/" className="text-sm uppercase tracking-[0.3em] text-background/70">
            ← Petra guide
          </Link>
          <h1 className="mt-5 font-display text-5xl leading-tight sm:text-6xl">
            Petra Video Studio
          </h1>
          <p className="mt-4 max-w-xl text-background/80">
            Fill the queue with the shots you want. An automated agent wakes up every
            hour, takes the next prompt in line and renders a short cinematic clip.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-16">
        <section className="rounded-3xl bg-background p-6 shadow-sand sm:p-8">
          <h2 className="text-3xl text-foreground">Add a prompt to the queue</h2>
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Golden hour drone shot gliding through the Siq towards the Treasury, dust in the light…"
            className="mt-4"
          />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={() => void addPrompt()}>Add to queue</Button>
            <Button variant="outline" disabled={busy} onClick={() => void runNow()}>
              {busy ? "Working…" : "Generate now"}
            </Button>
            <span className="text-sm text-muted-foreground">
              Rendering takes 1–3 minutes per clip.
            </span>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-3xl text-foreground">Queue</h2>
          <ul className="mt-5 space-y-3">
            {prompts.length === 0 && (
              <li className="text-muted-foreground">Nothing queued yet.</li>
            )}
            {prompts.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-background/70 px-5 py-4"
              >
                <span className="max-w-xl text-foreground">{p.prompt}</span>
                <span
                  className={`rounded-full px-3 py-1 text-xs uppercase tracking-wider ${
                    statusStyles[p.status] ?? "bg-muted text-muted-foreground"
                  }`}
                  title={p.error ?? undefined}
                >
                  {p.status}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14">
          <h2 className="text-3xl text-foreground">Gallery</h2>
          <div className="mt-6 grid gap-8 sm:grid-cols-2">
            {clips.length === 0 && (
              <p className="text-muted-foreground">
                No clips yet — the first one appears here when the agent finishes.
              </p>
            )}
            {clips.map((clip) => (
              <figure key={clip.id} className="overflow-hidden rounded-3xl bg-background shadow-sand">
                <video src={clip.src} controls playsInline className="aspect-video w-full bg-foreground" />
                <figcaption className="px-5 py-4 text-sm text-muted-foreground">
                  {clip.prompt}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
