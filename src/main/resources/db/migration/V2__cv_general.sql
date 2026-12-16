-- Permite guardar el CV principal (versión general) además de QA y Full Stack
ALTER TABLE cv DROP CONSTRAINT cv_base_check;
ALTER TABLE cv ADD CONSTRAINT cv_base_check CHECK (base IN ('QA', 'FULLSTACK', 'GENERAL'));
