-- Migration 0008: Fix profiles RLS infinite recursion and add verified order claiming RPC
-- Target Project: custom-watches (xnvkvjetdpghgkvatjcx)

-- 1. Fix profiles_update_own policy (remove recursive self-select; trg_prevent_role_escalation protects `role`)
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id OR public.is_admin())
  WITH CHECK ((SELECT auth.uid()) = id OR public.is_admin());

-- 2. RPC: Link any unowned guest orders matching the signed-in user's verified email
CREATE OR REPLACE FUNCTION public.claim_my_orders()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_email text;
  v_confirmed boolean;
  v_updated integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN 0;
  END IF;

  SELECT lower(email), (email_confirmed_at IS NOT NULL)
  INTO v_email, v_confirmed
  FROM auth.users
  WHERE id = v_uid;

  IF NOT v_confirmed OR v_email IS NULL OR v_email = '' THEN
    RETURN 0;
  END IF;

  UPDATE public.orders
  SET user_id = v_uid
  WHERE user_id IS NULL
    AND lower(customer_email) = v_email;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_my_orders() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_my_orders() TO authenticated;
