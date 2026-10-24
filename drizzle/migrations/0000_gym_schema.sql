CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  goal_weight NUMERIC(5,1),
  unit TEXT NOT NULL DEFAULT 'kg' CHECK (unit IN ('kg','lb')),
  default_rest INTEGER NOT NULL DEFAULT 90 CHECK (default_rest BETWEEN 0 AND 900),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles select own" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles insert own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles update own" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Routines
CREATE TABLE public.routines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  exercises JSONB NOT NULL DEFAULT '[]',
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_routines_user ON public.routines(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.routines TO authenticated;
GRANT ALL ON public.routines TO service_role;
ALTER TABLE public.routines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "routines select own" ON public.routines FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "routines insert own" ON public.routines FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "routines update own" ON public.routines FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "routines delete own" ON public.routines FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER routines_updated_at BEFORE UPDATE ON public.routines FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Weekly plan: one routine per weekday (0 = domingo ... 6 = sábado)
CREATE TABLE public.plan_days (
  user_id UUID NOT NULL,
  weekday SMALLINT NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  routine_id UUID NOT NULL REFERENCES public.routines(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, weekday)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.plan_days TO authenticated;
GRANT ALL ON public.plan_days TO service_role;
ALTER TABLE public.plan_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "plan select own" ON public.plan_days FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "plan insert own" ON public.plan_days FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "plan update own" ON public.plan_days FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "plan delete own" ON public.plan_days FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Workouts (finished sessions)
CREATE TABLE public.workouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  routine_id UUID REFERENCES public.routines(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  duration_sec INTEGER NOT NULL DEFAULT 0,
  exercises JSONB NOT NULL DEFAULT '[]',
  total_volume NUMERIC(12,1) NOT NULL DEFAULT 0,
  total_sets INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_workouts_user_started ON public.workouts(user_id, started_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workouts TO authenticated;
GRANT ALL ON public.workouts TO service_role;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "workouts select own" ON public.workouts FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "workouts insert own" ON public.workouts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "workouts update own" ON public.workouts FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "workouts delete own" ON public.workouts FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Body weight log
CREATE TABLE public.body_weights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  measured_on DATE NOT NULL DEFAULT CURRENT_DATE,
  weight NUMERIC(5,1) NOT NULL CHECK (weight > 0 AND weight < 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, measured_on)
);
CREATE INDEX idx_body_weights_user ON public.body_weights(user_id, measured_on);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.body_weights TO authenticated;
GRANT ALL ON public.body_weights TO service_role;
ALTER TABLE public.body_weights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bw select own" ON public.body_weights FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "bw insert own" ON public.body_weights FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "bw update own" ON public.body_weights FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "bw delete own" ON public.body_weights FOR DELETE TO authenticated USING (auth.uid() = user_id);