-- Add allow_participation column to polls table
ALTER TABLE public.polls 
ADD COLUMN IF NOT EXISTS allow_participation BOOLEAN NOT NULL DEFAULT true;

-- Add comment to describe the column
COMMENT ON COLUMN public.polls.allow_participation IS 'Controls whether users can participate in the poll via the Participate button';
