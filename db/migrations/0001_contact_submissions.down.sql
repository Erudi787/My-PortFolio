-- Revert 0001. Destroys every stored submission: export them first
-- (SELECT * FROM public.contact_submissions) if they are wanted.
DROP TABLE IF EXISTS public.contact_submissions;
