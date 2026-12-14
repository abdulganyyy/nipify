-- ============================================================================
-- Nipify — Skema Database & Aturan Row Level Security (Supabase PostgreSQL)
-- Acuan: PRD.md Bagian 5.3 & 5.4 (KEPMENPANRB No. 674 Tahun 2026)
-- ============================================================================

-- Pastikan ekstensi pgcrypto tersedia untuk gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Tabel profiles: menyimpan identitas username & target kategori passing grade
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE,
  target_category TEXT NOT NULL DEFAULT 'umum'
    CHECK (target_category IN ('umum', 'cumlaude_diaspora', 'disabilitas_papua')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel questions: mendukung soal teks & figural, serta skor TWK/TIU (5/0) & TKP (1-5)
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_code TEXT NOT NULL UNIQUE, -- Kode unik idempoten untuk script seed JSON (mis: 'TWK-2026-0001')
  subtest TEXT NOT NULL CHECK (subtest IN ('TWK', 'TIU', 'TKP')),
  topic_group TEXT,                   -- Misal untuk TIU: 'Verbal' | 'Numerik' | 'Figural'
  sub_materi TEXT NOT NULL,           -- Misal: 'Silogisme', 'Penalaran Matriks', 'Anti Radikalisme'
  is_official_2026 BOOLEAN NOT NULL DEFAULT TRUE,
  package_tag TEXT,                   -- Opsional: pengelompokan paket tryout
  question_text TEXT NOT NULL,
  question_image_url TEXT,
  -- Format options JSONB: [{"key":"A","text":"...","score":5,"image_url":null}, ...]
  options JSONB NOT NULL,
  correct_option TEXT,                -- 'A'..'E' untuk TWK/TIU; opsi skor 5 untuk TKP
  explanation TEXT NOT NULL,
  source_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel exam_sessions: sesi latihan belajar maupun simulasi CAT
CREATE TABLE IF NOT EXISTS public.exam_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('study', 'simulation')),
  title TEXT NOT NULL,
  passing_grade_category TEXT NOT NULL DEFAULT 'umum'
    CHECK (passing_grade_category IN ('umum', 'cumlaude_diaspora', 'disabilitas_papua')),
  status TEXT NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'completed', 'expired')),
  duration_seconds INTEGER,           -- 6000 (100 mnt) / 7800 (130 mnt) untuk simulation; NULL untuk study
  question_ids UUID[] NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  score_twk INTEGER NOT NULL DEFAULT 0,
  score_tiu INTEGER NOT NULL DEFAULT 0,
  score_tkp INTEGER NOT NULL DEFAULT 0,
  total_score INTEGER NOT NULL DEFAULT 0,
  is_passed BOOLEAN
);

-- 4. Tabel user_answers: jawaban per butir soal per sesi
CREATE TABLE IF NOT EXISTS public.user_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.exam_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  question_order INTEGER NOT NULL,
  selected_option TEXT CHECK (selected_option IN ('A', 'B', 'C', 'D', 'E')),
  score_earned INTEGER NOT NULL DEFAULT 0 CHECK (score_earned BETWEEN 0 AND 5),
  is_skipped BOOLEAN NOT NULL DEFAULT FALSE,
  is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, question_id)
);

-- Indeks unik case-insensitive pada username untuk mencegah duplikasi kapital/kecil
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON public.profiles(LOWER(username));

-- Indeks untuk performa query dashboard & navigasi sesi
CREATE INDEX IF NOT EXISTS idx_questions_subtest_materi
  ON public.questions(subtest, sub_materi);
CREATE INDEX IF NOT EXISTS idx_exam_sessions_user_status
  ON public.exam_sessions(user_id, status, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_answers_session
  ON public.user_answers(session_id, question_order);
CREATE INDEX IF NOT EXISTS idx_user_answers_user_question
  ON public.user_answers(user_id, question_id);

-- ============================================================================
-- Triggers: Otomatisasi updated_at & pembuatan baris profiles saat registrasi
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username TEXT;
  v_category TEXT;
BEGIN
  v_username := LOWER(TRIM(COALESCE(
    NEW.raw_user_meta_data ->> 'username',
    SPLIT_PART(NEW.email, '@', 1)
  )));

  v_category := COALESCE(NEW.raw_user_meta_data ->> 'target_category', 'umum');
  IF v_category NOT IN ('umum', 'cumlaude_diaspora', 'disabilitas_papua') THEN
    v_category := 'umum';
  END IF;

  INSERT INTO public.profiles (id, username, target_category)
  VALUES (NEW.id, v_username, v_category)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_answers ENABLE ROW LEVEL SECURITY;

-- PROFILES: pengguna hanya bisa melihat, menambah, dan mengubah profilnya sendiri
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- QUESTIONS: dapat dibaca oleh seluruh user terautentikasi; tulis/update hanya via service_role
DROP POLICY IF EXISTS "Authenticated users can read questions" ON public.questions;
CREATE POLICY "Authenticated users can read questions"
  ON public.questions FOR SELECT
  TO authenticated
  USING (true);

-- EXAM SESSIONS: isolasi penuh per user_id
DROP POLICY IF EXISTS "Users can manage own exam sessions" ON public.exam_sessions;
CREATE POLICY "Users can manage own exam sessions"
  ON public.exam_sessions FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- USER ANSWERS: isolasi penuh per user_id; hanya dapat diubah jika sesi simulasi masih in_progress
DROP POLICY IF EXISTS "Users can manage own answers" ON public.user_answers;
DROP POLICY IF EXISTS "Users can view own answers" ON public.user_answers;
CREATE POLICY "Users can view own answers"
  ON public.user_answers FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own active answers" ON public.user_answers;
CREATE POLICY "Users can insert own active answers"
  ON public.user_answers FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.exam_sessions s
      WHERE s.id = session_id
        AND s.user_id = auth.uid()
        AND (s.mode = 'study' OR s.status = 'in_progress')
    )
  );

DROP POLICY IF EXISTS "Users can update own active answers" ON public.user_answers;
CREATE POLICY "Users can update own active answers"
  ON public.user_answers FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.exam_sessions s
      WHERE s.id = session_id
        AND s.user_id = auth.uid()
        AND (s.mode = 'study' OR s.status = 'in_progress')
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.exam_sessions s
      WHERE s.id = session_id
        AND s.user_id = auth.uid()
        AND (s.mode = 'study' OR s.status = 'in_progress')
    )
  );

DROP POLICY IF EXISTS "Users can delete own active answers" ON public.user_answers;
CREATE POLICY "Users can delete own active answers"
  ON public.user_answers FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.exam_sessions s
      WHERE s.id = session_id
        AND s.user_id = auth.uid()
        AND (s.mode = 'study' OR s.status = 'in_progress')
    )
  );
