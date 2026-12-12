CREATE TABLE perfil (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre      VARCHAR(120) NOT NULL,
    habilidades JSONB        NOT NULL,
    version     INTEGER      NOT NULL DEFAULT 1
);

CREATE TABLE oferta (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titulo     VARCHAR(200) NOT NULL,
    empresa    VARCHAR(200),
    url        TEXT,
    texto      TEXT         NOT NULL,
    requisitos JSONB        NOT NULL,
    creada_en  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE cv (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    perfil_id      BIGINT      NOT NULL REFERENCES perfil (id),
    base           VARCHAR(20) NOT NULL CHECK (base IN ('QA', 'FULLSTACK')),
    version_perfil INTEGER     NOT NULL,
    contenido      JSONB       NOT NULL,
    cubre          JSONB       NOT NULL,
    creado_en      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE postulacion (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    oferta_id   BIGINT      NOT NULL UNIQUE REFERENCES oferta (id),
    cv_id       BIGINT      REFERENCES cv (id),
    estado      VARCHAR(20) NOT NULL DEFAULT 'GUARDADA'
                CHECK (estado IN ('GUARDADA', 'ENVIADA', 'ENTREVISTA', 'RECHAZADA', 'ACEPTADA')),
    pdf_enviado BYTEA,
    enviada_en  TIMESTAMPTZ,
    -- una postulación que ya salió debe saber con qué CV se envió
    CHECK (estado = 'GUARDADA' OR cv_id IS NOT NULL)
);
