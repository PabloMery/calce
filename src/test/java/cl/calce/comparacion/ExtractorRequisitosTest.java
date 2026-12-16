package cl.calce.comparacion;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.Set;
import org.junit.jupiter.api.Test;

class ExtractorRequisitosTest {

    private final ExtractorRequisitos extractor = new ExtractorRequisitos();

    @Test
    void reconoceLosRequisitosDeUnaOfertaTipica() {
        String oferta = "Buscamos Software Engineer Jr con Java/Spring Boot o C#/.NET, APIs REST, "
                + "SQL, Git, pruebas unitarias y de integración, CI/CD y code review.";

        assertEquals(Set.of("java", "spring boot", "c#", ".net", "api rest", "sql", "git",
                "pruebas unitarias", "pruebas de integración", "ci/cd", "code review"),
                extractor.extraer(oferta));
    }

    @Test
    void noConfundePalabrasQueContienenOtras() {
        assertEquals(Set.of("javascript", "postgresql"),
                extractor.extraer("JavaScript y PostgreSQL. Perfil digital, resto remoto."));
    }

    @Test
    void toleraSaltosDeLineaYMayusculas() {
        assertEquals(Set.of("spring boot", "api rest"), extractor.extraer("SPRING\nBOOT y API  Rest"));
    }

    @Test
    void normalizaLasHabilidadesDelPerfil() {
        assertEquals(Set.of("spring boot", "node.js", "figma"),
                extractor.normalizar(Set.of(" SpringBoot ", "NodeJS", "Figma", "  ")));
    }

    @Test
    void reconoceBasesDeDatosNubeYMicroservicios() {
        assertEquals(Set.of("aws", "oracle", "mysql", "sql server", "sql", "express.js", "microservicios"),
                extractor.extraer("AWS, Oracle, MySQL, SQL Server, Express.js y microservicios"));
        assertEquals(Set.of(), extractor.extraer("Trabajo en una empresa de envíos express"));
    }

    @Test
    void textoSinTecnologiasNoEncuentraNada() {
        assertEquals(Set.of(), extractor.extraer("Se busca persona proactiva."));
    }
}
