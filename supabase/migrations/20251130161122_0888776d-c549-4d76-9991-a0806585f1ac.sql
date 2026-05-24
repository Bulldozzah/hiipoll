-- Add results_visibility field to polls table
CREATE TYPE public.results_visibility AS ENUM ('live', 'after_close');

ALTER TABLE public.polls 
ADD COLUMN results_visibility results_visibility NOT NULL DEFAULT 'after_close';