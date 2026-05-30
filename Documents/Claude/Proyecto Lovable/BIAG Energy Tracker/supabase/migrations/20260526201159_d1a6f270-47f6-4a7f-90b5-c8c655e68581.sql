
-- ===== Enum =====
CREATE TYPE public.app_role AS ENUM ('admin', 'promotor');

-- ===== profiles =====
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  organization_name TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ===== user_roles =====
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- ===== Security definer functions =====
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.get_user_org(_user_id UUID)
RETURNS TEXT
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT organization_name FROM public.profiles WHERE id = _user_id;
$$;

CREATE OR REPLACE FUNCTION public.is_active(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE((SELECT is_active FROM public.profiles WHERE id = _user_id), false);
$$;

-- ===== Trigger: auto-create profile =====
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, organization_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'organization_name'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at trigger on profiles
CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ===== Policies: profiles =====
CREATE POLICY "Users view own profile" ON public.profiles
FOR SELECT TO authenticated
USING (auth.uid() = id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users update own profile" ON public.profiles
FOR UPDATE TO authenticated
USING (auth.uid() = id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins insert profiles" ON public.profiles
FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins delete profiles" ON public.profiles
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- ===== Policies: user_roles =====
CREATE POLICY "Users view own roles" ON public.user_roles
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage roles insert" ON public.user_roles
FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage roles update" ON public.user_roles
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage roles delete" ON public.user_roles
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- ===== Replace existing public policies on liquidaciones =====
DROP POLICY IF EXISTS "Anyone can view liquidaciones" ON public.liquidaciones;
DROP POLICY IF EXISTS "Anyone can insert liquidaciones" ON public.liquidaciones;
DROP POLICY IF EXISTS "Anyone can update liquidaciones" ON public.liquidaciones;
DROP POLICY IF EXISTS "Anyone can delete liquidaciones" ON public.liquidaciones;

REVOKE SELECT, INSERT, UPDATE, DELETE ON public.liquidaciones FROM anon;

CREATE POLICY "Admin or own org view liquidaciones" ON public.liquidaciones
FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR promotor = public.get_user_org(auth.uid()));

CREATE POLICY "Admin or own org insert liquidaciones" ON public.liquidaciones
FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin') OR promotor = public.get_user_org(auth.uid()));

CREATE POLICY "Admin or own org update liquidaciones" ON public.liquidaciones
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR promotor = public.get_user_org(auth.uid()));

CREATE POLICY "Admin delete liquidaciones" ON public.liquidaciones
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- ===== Replace existing public policies on costos =====
DROP POLICY IF EXISTS "Anyone can view costos" ON public.costos;
DROP POLICY IF EXISTS "Anyone can insert costos" ON public.costos;
DROP POLICY IF EXISTS "Anyone can update costos" ON public.costos;
DROP POLICY IF EXISTS "Anyone can delete costos" ON public.costos;

REVOKE SELECT, INSERT, UPDATE, DELETE ON public.costos FROM anon;

CREATE POLICY "Admin or own org view costos" ON public.costos
FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR promotor = public.get_user_org(auth.uid()));

CREATE POLICY "Admin or own org insert costos" ON public.costos
FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin') OR promotor = public.get_user_org(auth.uid()));

CREATE POLICY "Admin or own org update costos" ON public.costos
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR promotor = public.get_user_org(auth.uid()));

CREATE POLICY "Admin delete costos" ON public.costos
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
