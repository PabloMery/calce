-- Un CV adaptado a una oferta no reemplaza al CV base de su tipo
ALTER TABLE cv ADD COLUMN adaptado BOOLEAN NOT NULL DEFAULT false;
-- La vigencia se decide por las habilidades; estas versiones ya no se leían
ALTER TABLE cv DROP COLUMN version_perfil;
ALTER TABLE perfil DROP COLUMN version;
