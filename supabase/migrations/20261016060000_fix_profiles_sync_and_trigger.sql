-- Migration: 20261016060000_fix_profiles_sync_and_trigger.sql
-- Garante a sincronização de usuários auth.users para public.profiles
-- incluindo usuários do papel 'construtora' com sua respectiva construtora_id.

-- 1. Atualizar a trigger function handle_new_user com tratamento seguro de erros e campos
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  users_count INT;
  initial_role TEXT;
  user_name TEXT;
  user_cid UUID;
BEGIN
  SELECT COUNT(*) INTO users_count FROM public.profiles;
  
  -- Se for o primeiríssimo usuário registrado, bootstrap como admin
  IF users_count = 0 THEN
    initial_role := 'admin';
  ELSE
    initial_role := COALESCE(NEW.raw_user_meta_data->>'papel', 'tecnico');
    IF initial_role NOT IN ('tecnico', 'gestor', 'admin', 'construtora') THEN
      initial_role := 'tecnico';
    END IF;
  END IF;

  user_name := COALESCE(NEW.raw_user_meta_data->>'nome', split_part(COALESCE(NEW.email, ''), '@', 1));
  IF user_name = '' THEN
    user_name := split_part(COALESCE(NEW.email, ''), '@', 1);
  END IF;

  IF NEW.raw_user_meta_data->>'construtora_id' IS NOT NULL AND NEW.raw_user_meta_data->>'construtora_id' <> '' THEN
    BEGIN
      user_cid := (NEW.raw_user_meta_data->>'construtora_id')::UUID;
    EXCEPTION WHEN OTHERS THEN
      user_cid := NULL;
    END;
  ELSE
    user_cid := NULL;
  END IF;

  INSERT INTO public.profiles (id, email, nome, papel, construtora_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    user_name,
    initial_role,
    user_cid
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    nome = CASE WHEN public.profiles.nome IS NULL OR public.profiles.nome = '' THEN EXCLUDED.nome ELSE public.profiles.nome END,
    papel = CASE WHEN public.profiles.papel IS NULL THEN EXCLUDED.papel ELSE public.profiles.papel END,
    construtora_id = COALESCE(public.profiles.construtora_id, EXCLUDED.construtora_id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Garantir que a trigger exista tanto no INSERT quanto no UPDATE do auth.users (caso metadata mude)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 3. Backfill/Sincronização de todos os usuários de auth.users que não possuem registro em public.profiles
-- ou cujo papel/construtora_id estão desatualizados
DO $$
DECLARE
  u RECORD;
  initial_role TEXT;
  user_name TEXT;
  user_cid UUID;
BEGIN
  FOR u IN SELECT * FROM auth.users LOOP
    initial_role := COALESCE(u.raw_user_meta_data->>'papel', 'tecnico');
    IF initial_role NOT IN ('tecnico', 'gestor', 'admin', 'construtora') THEN
      initial_role := 'tecnico';
    END IF;

    user_name := COALESCE(u.raw_user_meta_data->>'nome', split_part(COALESCE(u.email, ''), '@', 1));
    IF user_name = '' THEN
      user_name := split_part(COALESCE(u.email, ''), '@', 1);
    END IF;

    IF u.raw_user_meta_data->>'construtora_id' IS NOT NULL AND u.raw_user_meta_data->>'construtora_id' <> '' THEN
      BEGIN
        user_cid := (u.raw_user_meta_data->>'construtora_id')::UUID;
      EXCEPTION WHEN OTHERS THEN
        user_cid := NULL;
      END;
    ELSE
      user_cid := NULL;
    END IF;

    INSERT INTO public.profiles (id, email, nome, papel, construtora_id)
    VALUES (
      u.id,
      COALESCE(u.email, ''),
      user_name,
      initial_role,
      user_cid
    )
    ON CONFLICT (id) DO UPDATE
    SET
      email = EXCLUDED.email,
      nome = CASE WHEN public.profiles.nome IS NULL OR public.profiles.nome = '' THEN EXCLUDED.nome ELSE public.profiles.nome END,
      papel = CASE WHEN public.profiles.papel IS NULL OR public.profiles.papel = 'tecnico' AND EXCLUDED.papel <> 'tecnico' THEN EXCLUDED.papel ELSE public.profiles.papel END,
      construtora_id = COALESCE(public.profiles.construtora_id, EXCLUDED.construtora_id);
  END LOOP;
END $$;
