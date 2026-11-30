DROP POLICY IF EXISTS "read config" ON public.fleet_debt_auto_config;
CREATE POLICY "read config" ON public.fleet_debt_auto_config FOR SELECT TO authenticated
USING (
  tenant_id = (SELECT public.current_tenant_id())
  AND ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role))
    OR (SELECT public.has_role((SELECT auth.uid()), 'moderator'::app_role))
    OR (SELECT public.has_role((SELECT auth.uid()), 'operador'::app_role)))
);