CREATE TABLE public.expression_of_interest_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  parent_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  student_name text NOT NULL,
  entry_year text NOT NULL,
  grade_interest text,
  message text,
  consent boolean NOT NULL,
  is_spam boolean NOT NULL DEFAULT false
);

GRANT ALL ON public.expression_of_interest_submissions TO service_role;

ALTER TABLE public.expression_of_interest_submissions ENABLE ROW LEVEL SECURITY;

CREATE INDEX expression_of_interest_submissions_created_at_idx
  ON public.expression_of_interest_submissions (created_at DESC);

CREATE TABLE public.application_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  student_name text NOT NULL,
  date_of_birth date NOT NULL,
  current_school text,
  current_grade text,
  entry_year text NOT NULL,
  desired_grade text NOT NULL,
  parent_name text NOT NULL,
  relationship text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  city text,
  notes text,
  consent boolean NOT NULL,
  declaration boolean NOT NULL,
  is_spam boolean NOT NULL DEFAULT false
);

GRANT ALL ON public.application_submissions TO service_role;

ALTER TABLE public.application_submissions ENABLE ROW LEVEL SECURITY;

CREATE INDEX application_submissions_created_at_idx
  ON public.application_submissions (created_at DESC);