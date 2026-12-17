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
    void distingueReactDeReactNative() {
        assertEquals(Set.of("react native"), extractor.extraer("Experiencia en React Native"));
        assertEquals(Set.of("react"), extractor.extraer("React JS"));
        assertEquals(Set.of("react", "react native"), extractor.extraer("React y React Native"));
        assertEquals(Set.of("react native"), extractor.normalizar(Set.of("React Native")));
    }

    @Test
    void reconoceOtrasFormasDeEscribirlas() {
        assertEquals(Set.of("node.js", "java", "spring boot", "api rest", "html", "css"),
                extractor.extraer("Node, Java8, Spring-Boot, servicios REST, HTML5 y CSS3"));
    }

    @Test
    void reconoceHerramientasFrecuentesEnOfertas() {
        assertEquals(Set.of("angular", "kubernetes", "azure", "linux", "selenium", "postman", "jira"),
                extractor.extraer("Angular, Kubernetes, Azure, Linux, Selenium, Postman y Jira"));
    }

    /** Frases tomadas de ofertas reales en las que faltaban requisitos. */
    @Test
    void reconoceLoQuePidenOfertasReales() {
        assertEquals(Set.of("python", "django", "api rest", "soap", "linux", "power bi", "odoo", "scrum", "kanban", "uml"),
                extractor.extraer("Python (idealmente Django), servicios web (API REST y SOAP) y Linux. "
                        + "Power BI, ERPs como Odoo, metodologías ágiles (Scrum, Kanban) y UML"));
        assertEquals(Set.of("aws", "mage", "airflow"), extractor.extraer("Conocimientos en AWS, Mage y Airflow."));
        assertEquals(Set.of("fastapi"), extractor.extraer("FastAPI"));
        assertEquals(Set.of("blazor", "entity framework", "swagger", "sql", "pl/sql",
                        "pruebas unitarias", "pruebas de integración"),
                extractor.extraer("Blazor Server, Entity Framework Core, OpenAPI/Swagger, PL/SQL "
                        + "y pruebas unitarias e integración"));
        assertEquals(Set.of(), extractor.extraer("Cuida la imagen de la empresa"));
    }

    /** Frases de las ofertas a las que se postuló en la fase 3. */
    @Test
    void reconoceAgentesDeIaYPlanesDePrueba() {
        assertEquals(Set.of("etl", "data warehouse"),
                extractor.extraer("ETL para ingesta de datos en datawarehouse"));
        assertEquals(Set.of("agentes de ia", "gemini"),
                extractor.extraer("Dominio en herramientas de IA, agentes, orquestación y flujos con Gemini"));
        assertEquals(Set.of("agentes de ia"), extractor.extraer("Diseñar e implementar agentes de IA"));
        assertEquals(Set.of("agentes de ia", "planes de prueba"),
                extractor.extraer("Calidad de sistemas con IA/ML y agentes. Diseño de estrategias y planes de prueba"));
        assertEquals(Set.of(), extractor.extraer("Supervisar agentes de call center y agentes de ventas"));
    }

    @Test
    void buscaLasHabilidadesPropiasQueNoEstanEnElCatalogo() {
        assertEquals(Set.of("java", "figma", "c++"),
                extractor.extraer("Java, Figma y C++.", Set.of("figma", "c++", "sql", "go")));
        assertEquals(Set.of(), extractor.extraer("Figmas y gota", Set.of("figma", "go")));
    }

    @Test
    void noConfundeTecnologiasConPalabrasComunes() {
        assertEquals(Set.of(), extractor.extraer("We need a solid team to excel, with spark and glue. "
                + "Ir al helm, go to market, un trago y el rest del equipo"));
        assertEquals(Set.of("solid", "excel", "spark", "rag", "sap"),
                extractor.extraer("Principios SOLID, Excel avanzado, Spark, RAG y SAP"));
    }

    @Test
    void distingueProductosConNombresParecidos() {
        assertEquals(Set.of("github actions"), extractor.extraer("GitHub Actions"));
        assertEquals(Set.of("azure devops"), extractor.extraer("Azure DevOps"));
        assertEquals(Set.of("ruby on rails"), extractor.extraer("Ruby on Rails"));
        assertEquals(Set.of("spring boot"), extractor.extraer("Spring Boot"));
        assertEquals(Set.of("spring", "github"), extractor.extraer("Spring y GitHub"));
        assertEquals(Set.of("api rest", "graphql"), extractor.extraer("servicios externos (REST / GraphQL)"));
    }

    @Test
    void textoSinTecnologiasNoEncuentraNada() {
        assertEquals(Set.of(), extractor.extraer("Se busca persona proactiva."));
    }
}
