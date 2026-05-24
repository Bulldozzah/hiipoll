-- Add collect_demographics column to polls table
ALTER TABLE public.polls 
ADD COLUMN collect_demographics boolean NOT NULL DEFAULT false;

-- Create vote_demographics table to store demographic information
CREATE TABLE public.vote_demographics (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vote_id uuid NOT NULL REFERENCES public.votes(id) ON DELETE CASCADE,
  age_range text,
  gender text,
  profession text,
  education_level text,
  location text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on vote_demographics
ALTER TABLE public.vote_demographics ENABLE ROW LEVEL SECURITY;

-- Admins can view all demographics
CREATE POLICY "Admins can view all demographics"
ON public.vote_demographics
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Users can view demographics for public polls
CREATE POLICY "Users can view demographics for public polls"
ON public.vote_demographics
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.votes
    JOIN public.polls ON votes.poll_id = polls.id
    WHERE votes.id = vote_demographics.vote_id
    AND polls.is_public = true
  )
);

-- Users can insert their own demographics when voting
CREATE POLICY "Users can insert demographics when voting"
ON public.vote_demographics
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.votes
    JOIN public.polls ON votes.poll_id = polls.id
    WHERE votes.id = vote_demographics.vote_id
    AND polls.status = 'active'::poll_status
    AND polls.is_public = true
  )
);