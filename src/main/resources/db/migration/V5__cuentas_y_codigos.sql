-- Lo único de cada persona que se guarda en la nube: sus CV siguen en su navegador
CREATE TABLE cuenta (
    id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    google_id VARCHAR(255) NOT NULL UNIQUE,
    correo    VARCHAR(320) NOT NULL,
    creada_en TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Solo la huella: quien lea esta tabla no obtiene códigos que pueda usar
CREATE TABLE codigo (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    huella       CHAR(64)    NOT NULL UNIQUE,
    creado_en    TIMESTAMPTZ NOT NULL DEFAULT now(),
    canjeado_por BIGINT      UNIQUE REFERENCES cuenta (id),
    canjeado_en  TIMESTAMPTZ,
    CHECK ((canjeado_por IS NULL) = (canjeado_en IS NULL))
);
