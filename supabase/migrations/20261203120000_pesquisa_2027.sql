-- Pesquisa de fim de temporada / planejamento 2027.
-- Qualquer visitante pode ENVIAR uma resposta (não há login para participantes),
-- mas só ADMs podem LER ou APAGAR as respostas.

CREATE TABLE IF NOT EXISTS public.pesquisa_2027_respostas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  nome text NOT NULL CHECK (char_length(btrim(nome)) BETWEEN 2 AND 80),
  clube text CHECK (clube IS NULL OR char_length(clube) <= 80),
  adm_destaque text CHECK (adm_destaque IS NULL OR char_length(adm_destaque) <= 80),
  -- Demais respostas (notas e textos livres); validadas no front.
  respostas jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (pg_column_size(respostas) <= 20000)
);

ALTER TABLE public.pesquisa_2027_respostas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Qualquer um pode responder" ON public.pesquisa_2027_respostas;
DROP POLICY IF EXISTS "Admins podem ler" ON public.pesquisa_2027_respostas;
DROP POLICY IF EXISTS "Admins podem apagar" ON public.pesquisa_2027_respostas;

CREATE POLICY "Qualquer um pode responder" ON public.pesquisa_2027_respostas
  FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "Admins podem ler" ON public.pesquisa_2027_respostas
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins podem apagar" ON public.pesquisa_2027_respostas
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
