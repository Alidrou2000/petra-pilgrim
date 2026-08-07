CREATE TABLE public.video_prompts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt text NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  job_id text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  finished_at timestamptz
);

CREATE TABLE public.generated_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt_id uuid REFERENCES public.video_prompts(id) ON DELETE SET NULL,
  prompt text NOT NULL,
  video_url text NOT NULL,
  seconds int NOT NULL DEFAULT 8,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.video_prompts TO anon, authenticated;
GRANT ALL ON public.video_prompts TO service_role;
GRANT SELECT ON public.generated_videos TO anon, authenticated;
GRANT ALL ON public.generated_videos TO service_role;

ALTER TABLE public.video_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generated_videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view the queue" ON public.video_prompts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can add a prompt" ON public.video_prompts FOR INSERT TO anon, authenticated WITH CHECK (char_length(prompt) BETWEEN 8 AND 500 AND status = 'queued');
CREATE POLICY "Anyone can view videos" ON public.generated_videos FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Public can read petra videos" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'petra-videos');