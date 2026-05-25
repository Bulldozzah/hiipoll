-- Consolidated Database Schema for Pulse Verified Vote
-- This file combines all migration files into a single comprehensive schema

-- ========================================
-- ENUM TYPES
-- ========================================

-- Drop existing enums if they exist (to handle re-runs)
DROP TYPE IF EXISTS public.app_role CASCADE;
DROP TYPE IF EXISTS public.poll_category CASCADE;
DROP TYPE IF EXISTS public.poll_status CASCADE;
DROP TYPE IF EXISTS public.poll_visibility CASCADE;
DROP TYPE IF EXISTS public.voting_method CASCADE;
DROP TYPE IF EXISTS public.results_visibility CASCADE;
DROP TYPE IF EXISTS public.poll_type CASCADE;

-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- Create enum for poll categories
CREATE TYPE public.poll_category AS ENUM ('politics', 'entertainment', 'sports', 'technology', 'lifestyle', 'education', 'health', 'business', 'governance', 'community', 'environment', 'other');

-- Create enum for poll status
CREATE TYPE public.poll_status AS ENUM ('draft', 'active', 'scheduled', 'closed');

-- Create enum for poll visibility
CREATE TYPE public.poll_visibility AS ENUM ('public', 'private', 'target_group');

-- Create enum for voting method
CREATE TYPE public.voting_method AS ENUM ('email', 'phone', 'whatsapp', 'corporate_email');

-- Create enum for results visibility
CREATE TYPE public.results_visibility AS ENUM ('live', 'after_close', 'admin_only');

-- Create enum for poll type
CREATE TYPE public.poll_type AS ENUM ('single_choice', 'multiple_choice', 'yes_no');

-- ========================================
-- TABLES
-- ========================================

-- Drop existing tables if they exist (to handle re-runs)
DROP TABLE IF EXISTS public.vote_demographics CASCADE;
DROP TABLE IF EXISTS public.profession_categories CASCADE;
DROP TABLE IF EXISTS public.education_levels CASCADE;
DROP TABLE IF EXISTS public.voter_verification CASCADE;
DROP TABLE IF EXISTS public.vote_answers CASCADE;
DROP TABLE IF EXISTS public.votes CASCADE;
DROP TABLE IF EXISTS public.poll_options CASCADE;
DROP TABLE IF EXISTS public.polls CASCADE;
DROP TABLE IF EXISTS public.user_roles CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- Drop existing functions if they exist (to handle re-runs)
DROP FUNCTION IF EXISTS public.has_role(UUID, app_role) CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS public.increment_vote_counts() CASCADE;

-- Drop existing triggers if they exist (to handle re-runs)
DO $$
BEGIN
  IF to_regclass('auth.users') IS NOT NULL THEN
    EXECUTE 'DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users';
  END IF;
END
$$;

DO $$
BEGIN
  IF to_regclass('public.profiles') IS NOT NULL THEN
    EXECUTE 'DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles';
  END IF;
END
$$;

DO $$
BEGIN
  IF to_regclass('public.polls') IS NOT NULL THEN
    EXECUTE 'DROP TRIGGER IF EXISTS update_polls_updated_at ON public.polls';
  END IF;
END
$$;

DO $$
BEGIN
  IF to_regclass('public.vote_answers') IS NOT NULL THEN
    EXECUTE 'DROP TRIGGER IF EXISTS increment_vote_counts_trigger ON public.vote_answers';
  END IF;
END
$$;

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, role)
);

-- Create polls table (consolidated from multiple versions)
CREATE TABLE public.polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  organization TEXT,
  category poll_category NOT NULL DEFAULT 'other',
  poll_type poll_type NOT NULL DEFAULT 'single_choice',
  max_selections INTEGER NOT NULL DEFAULT 1,
  required_demographics BOOLEAN NOT NULL DEFAULT false,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  start_date TIMESTAMP WITH TIME ZONE,
  end_date TIMESTAMP WITH TIME ZONE,
  visibility poll_visibility NOT NULL DEFAULT 'public',
  is_public BOOLEAN NOT NULL DEFAULT true,
  voting_method voting_method NOT NULL DEFAULT 'email',
  results_visibility results_visibility NOT NULL DEFAULT 'after_close',
  collect_demographics BOOLEAN NOT NULL DEFAULT false,
  demographics_visibility TEXT NOT NULL DEFAULT 'admin_only',
  allow_multiple_votes BOOLEAN NOT NULL DEFAULT false,
  allow_participation BOOLEAN NOT NULL DEFAULT true,
  status poll_status NOT NULL DEFAULT 'draft',
  total_votes INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create poll_options table
CREATE TABLE public.poll_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  option_text TEXT NOT NULL,
  image_url TEXT,
  vote_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create votes table (consolidated from multiple versions)
CREATE TABLE public.votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID REFERENCES public.polls(id) ON DELETE CASCADE NOT NULL,
  option_id UUID REFERENCES public.poll_options(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  selected_options JSONB NOT NULL DEFAULT '[]'::jsonb,
  voter_identifier TEXT,
  age_group TEXT,
  gender TEXT,
  province TEXT,
  district TEXT,
  occupation TEXT,
  education_level TEXT,
  ip_address TEXT,
  device_fingerprint TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(poll_id, user_id)
);

CREATE TABLE public.vote_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vote_id UUID NOT NULL REFERENCES public.votes(id) ON DELETE CASCADE,
  option_id UUID NOT NULL REFERENCES public.poll_options(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create voter_verification table
CREATE TABLE public.voter_verification (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID REFERENCES public.polls(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  voter_identifier TEXT,
  voted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(poll_id, user_id),
  UNIQUE(poll_id, voter_identifier)
);

-- Create vote_demographics table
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

-- Lookup table: profession categories
CREATE TABLE public.profession_categories (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Lookup table: provinces
CREATE TABLE public.provinces (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Lookup table: education levels
CREATE TABLE public.education_levels (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

INSERT INTO public.profession_categories (name, sort_order) VALUES
  ('Health & Medicine', 10),
  ('Technology & Engineering', 20),
  ('Education & Training', 30),
  ('Business & Finance', 40),
  ('Law, Governance & Public Service', 50),
  ('Creative Arts & Media', 60),
  ('Skilled Trades & Technical Work', 70),
  ('Agriculture & Environmental Sciences', 80),
  ('Safety, Security & Defense', 90),
  ('Hospitality, Tourism & Services', 100),
  ('Manufacturing & Industrial Work', 110),
  ('Science & Research', 120),
  ('Transportation & Logistics', 130),
  ('Construction & Infrastructure', 140),
  ('Social Services & Community Development', 150);

INSERT INTO public.provinces (name, sort_order) VALUES
  ('Central Province', 10),
  ('Copperbelt Province', 20),
  ('Eastern Province', 30),
  ('Luapula Province', 40),
  ('Lusaka Province', 50),
  ('Muchinga Province', 60),
  ('Northern Province', 70),
  ('North-Western Province', 80),
  ('Southern Province', 90),
  ('Western Province', 100);

INSERT INTO public.education_levels (name, sort_order) VALUES
  ('Early Childhood Education', 10),
  ('Primary Education', 20),
  ('Junior Secondary Education', 30),
  ('Senior Secondary Education', 40),
  ('Certificate Level', 50),
  ('Diploma Level', 60),
  ('Advanced Diploma', 70),
  ('Bachelor''s Degree', 80),
  ('Postgraduate Diploma', 90),
  ('Master''s Degree', 100),
  ('Doctorate (PhD)', 110),
  ('Postdoctoral / Research Fellowship', 120);

-- ========================================
-- INDEXES
-- ========================================

-- Create indexes for better performance
CREATE INDEX idx_polls_status ON public.polls(status);
CREATE INDEX idx_polls_created_at ON public.polls(created_at DESC);
CREATE INDEX idx_poll_options_poll_id ON public.poll_options(poll_id);
CREATE INDEX idx_votes_poll_id ON public.votes(poll_id);
CREATE INDEX idx_votes_option_id ON public.votes(option_id);
CREATE INDEX idx_vote_answers_vote_id ON public.vote_answers(vote_id);
CREATE INDEX idx_vote_answers_option_id ON public.vote_answers(option_id);
CREATE INDEX idx_voter_verification_poll_user ON public.voter_verification(poll_id, user_id);
CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);

-- ========================================
-- ROW LEVEL SECURITY
-- ========================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vote_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voter_verification ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vote_demographics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profession_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provinces ENABLE ROW LEVEL SECURITY;

-- Function to check if a user has a role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- ========================================
-- SECURITY POLICIES
-- ========================================

-- Profiles policies
CREATE POLICY "Profiles are viewable by everyone" 
  ON public.profiles FOR SELECT 
  USING (true);

CREATE POLICY "Users can update their own profile" 
  ON public.profiles FOR UPDATE 
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" 
  ON public.profiles FOR INSERT 
  WITH CHECK (auth.uid() = id);

-- Profession categories policies
CREATE POLICY "Profession categories are viewable by everyone"
  ON public.profession_categories
  FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage profession categories"
  ON public.profession_categories
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Education levels policies
CREATE POLICY "Education levels are viewable by everyone"
  ON public.education_levels
  FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage education levels"
  ON public.education_levels
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Provinces policies
CREATE POLICY "Provinces are viewable by everyone"
  ON public.provinces
  FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage provinces"
  ON public.provinces
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- User roles policies
CREATE POLICY "Users can view their own roles" 
  ON public.user_roles FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles" 
  ON public.user_roles FOR SELECT 
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can insert roles"
  ON public.user_roles FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can update roles"
  ON public.user_roles FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can delete roles"
  ON public.user_roles FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Polls policies
CREATE POLICY "Public polls are viewable by everyone" 
  ON public.polls FOR SELECT 
  USING (visibility = 'public' OR is_public = true OR auth.uid() = created_by OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can create polls" 
  ON public.polls FOR INSERT 
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can update polls" 
  ON public.polls FOR UPDATE 
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can delete polls" 
  ON public.polls FOR DELETE 
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Poll options policies
CREATE POLICY "Poll options are viewable with their poll"
  ON public.poll_options FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.polls
      WHERE polls.id = poll_options.poll_id
      AND (polls.is_public = true OR polls.visibility = 'public' OR public.has_role(auth.uid(), 'admin'::public.app_role))
    )
  );

CREATE POLICY "Admins can manage poll options"
  ON public.poll_options FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Votes policies
CREATE POLICY "Users can view votes for public polls"
  ON public.votes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.polls
      WHERE polls.id = votes.poll_id 
      AND (polls.is_public = true OR polls.visibility = 'public')
    )
  );

CREATE POLICY "Users can view their own votes" 
  ON public.votes FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all votes" 
  ON public.votes FOR SELECT 
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Users can cast votes"
  ON public.votes FOR INSERT
  WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM public.polls
      WHERE polls.id = votes.poll_id
      AND polls.status = 'active'
      AND (polls.is_public = true OR polls.visibility = 'public')
    )
  );

CREATE POLICY "Admins can manage all votes"
  ON public.votes FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Users can view vote answers for public polls"
  ON public.vote_answers FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.votes
      JOIN public.polls ON polls.id = votes.poll_id
      WHERE votes.id = vote_answers.vote_id
      AND (polls.is_public = true OR polls.visibility = 'public')
    )
  );

CREATE POLICY "Users can insert their own vote answers"
  ON public.vote_answers FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.votes
      JOIN public.polls ON polls.id = votes.poll_id
      WHERE votes.id = vote_answers.vote_id
      AND votes.user_id = auth.uid()
      AND polls.status = 'active'
    )
  );

CREATE POLICY "Admins can manage all vote answers"
  ON public.vote_answers FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Voter verification policies
CREATE POLICY "Users can view their own verification records" 
  ON public.voter_verification FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create verification records"
  ON public.voter_verification FOR INSERT
  WITH CHECK (
    user_id = auth.uid() OR user_id IS NULL
  );

CREATE POLICY "Admins can view all verification records" 
  ON public.voter_verification FOR SELECT 
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Vote demographics policies
CREATE POLICY "Admins can view all demographics"
  ON public.vote_demographics
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Users can view demographics for public polls"
  ON public.vote_demographics
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.votes
      JOIN public.polls ON votes.poll_id = polls.id
      WHERE votes.id = vote_demographics.vote_id
      AND (polls.is_public = true OR polls.visibility = 'public')
    )
  );

CREATE POLICY "Users can insert demographics when voting"
  ON public.vote_demographics
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.votes
      JOIN public.polls ON votes.poll_id = polls.id
      WHERE votes.id = vote_demographics.vote_id
      AND polls.status = 'active'::poll_status
      AND (polls.is_public = true OR polls.visibility = 'public')
    )
  );

-- ========================================
-- FUNCTIONS
-- ========================================

-- Function to check if a user has a role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
  
  -- Assign default user role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  RETURN NEW;
END;
$$;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Function to increment vote counts
CREATE OR REPLACE FUNCTION public.increment_vote_counts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.poll_options
  SET vote_count = vote_count + 1
  WHERE id = NEW.option_id;

  IF (
    SELECT COUNT(*)
    FROM public.vote_answers
    WHERE vote_id = NEW.vote_id
  ) = 1 THEN
    UPDATE public.polls
    SET total_votes = total_votes + 1
    WHERE id = (SELECT poll_id FROM public.votes WHERE id = NEW.vote_id);
  END IF;

  RETURN NEW;
END;
$$;

-- ========================================
-- TRIGGERS
-- ========================================

-- Trigger for new user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_polls_updated_at
  BEFORE UPDATE ON public.polls
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger for vote counting
CREATE TRIGGER increment_vote_counts_trigger
  AFTER INSERT ON public.vote_answers
  FOR EACH ROW EXECUTE FUNCTION public.increment_vote_counts();

-- ========================================
-- STORAGE BUCKET FOR POLL IMAGES
-- ========================================

-- Create storage bucket for poll option images
INSERT INTO storage.buckets (id, name, public)
VALUES ('poll-images', 'poll-images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload images
CREATE POLICY "Admins can upload poll images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'poll-images' 
    AND public.has_role(auth.uid(), 'admin'::public.app_role)
  );

-- Allow public read access to poll images
CREATE POLICY "Public can view poll images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'poll-images');

-- Allow admins to delete poll images
CREATE POLICY "Admins can delete poll images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'poll-images'
    AND public.has_role(auth.uid(), 'admin'::public.app_role)
  );
