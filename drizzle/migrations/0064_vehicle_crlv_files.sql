CREATE TABLE public.vehicle_crlv_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL DEFAULT public.current_tenant_id(),
  vehicle_id uuid NOT NULL UNIQUE REFERENCES public.vehicles(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  filename text NOT NULL,
  ano_licenciamento text,
  uf text,
  size_bytes integer,
  obtained_by uuid,
  obtained_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vehicle_crlv_files TO authenticated;
GRANT ALL ON public.vehicle_crlv_files TO service_role;
ALTER TABLE public.vehicle_crlv_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON public.vehicle_crlv_files AS RESTRICTIVE FOR ALL TO authenticated
  USING (tenant_id = (SELECT public.current_tenant_id())) WITH CHECK (tenant_id = (SELECT public.current_tenant_id()));
CREATE POLICY "Staff read crlv" ON public.vehicle_crlv_files FOR SELECT TO authenticated
  USING ((SELECT has_role(auth.uid(),'admin')) OR (SELECT has_role(auth.uid(),'moderator')) OR (SELECT has_role(auth.uid(),'operador')) OR (SELECT has_role(auth.uid(),'consultor')));
CREATE POLICY "Staff insert crlv" ON public.vehicle_crlv_files FOR INSERT TO authenticated
  WITH CHECK ((SELECT has_role(auth.uid(),'admin')) OR (SELECT has_role(auth.uid(),'moderator')) OR (SELECT has_role(auth.uid(),'operador')));
CREATE POLICY "Staff update crlv" ON public.vehicle_crlv_files FOR UPDATE TO authenticated
  USING ((SELECT has_role(auth.uid(),'admin')) OR (SELECT has_role(auth.uid(),'moderator')) OR (SELECT has_role(auth.uid(),'operador')))
  WITH CHECK ((SELECT has_role(auth.uid(),'admin')) OR (SELECT has_role(auth.uid(),'moderator')) OR (SELECT has_role(auth.uid(),'operador')));

CREATE POLICY "crlv read own tenant" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'vehicle-crlv' AND (storage.foldername(name))[1] = (SELECT public.current_tenant_id())::text
    AND ((SELECT has_role(auth.uid(),'admin')) OR (SELECT has_role(auth.uid(),'moderator')) OR (SELECT has_role(auth.uid(),'operador')) OR (SELECT has_role(auth.uid(),'consultor'))));
CREATE POLICY "crlv write own tenant" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'vehicle-crlv' AND (storage.foldername(name))[1] = (SELECT public.current_tenant_id())::text
    AND ((SELECT has_role(auth.uid(),'admin')) OR (SELECT has_role(auth.uid(),'moderator')) OR (SELECT has_role(auth.uid(),'operador'))));
CREATE POLICY "crlv update own tenant" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'vehicle-crlv' AND (storage.foldername(name))[1] = (SELECT public.current_tenant_id())::text
    AND ((SELECT has_role(auth.uid(),'admin')) OR (SELECT has_role(auth.uid(),'moderator')) OR (SELECT has_role(auth.uid(),'operador'))));