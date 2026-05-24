-- Add demographics_visibility column to polls table
ALTER TABLE public.polls 
ADD COLUMN IF NOT EXISTS demographics_visibility TEXT NOT NULL DEFAULT 'admin_only';

-- Add comment to describe the column
COMMENT ON COLUMN public.polls.demographics_visibility IS 'Controls visibility of demographic insights: "public" or "admin_only"';
