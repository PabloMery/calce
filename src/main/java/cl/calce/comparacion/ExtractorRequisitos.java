package cl.calce.comparacion;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;

/** Reconoce en el texto de una oferta las tecnologías de un catálogo. No usa IA. */
public class ExtractorRequisitos {

    private static final Map<String, Pattern> CATALOGO = new LinkedHashMap<>();

    static {
        agregar("java", "java", "java8", "java11", "java17", "java21");
        agregar("spring boot", "spring boot", "springboot", "spring-boot");
        agregar("c#", "c#");
        agregar(".net", ".net", "asp.net", "dotnet");
        agregar("blazor", "blazor");
        agregar("entity framework", "entity framework");
        agregar("python", "python");
        agregar("django", "django");
        agregar("fastapi", "fastapi", "fast api");
        agregar("javascript", "javascript");
        agregar("typescript", "typescript");
        agregar("html", "html", "html5");
        agregar("css", "css", "css3");
        // Saber React no es saber React Native: son requisitos distintos
        agregarRegex("react", "react(?:\\.js|js| js)?(?! native)");
        agregar("react native", "react native");
        agregar("angular", "angular", "angularjs");
        agregar("vue", "vue", "vue.js", "vuejs");
        agregar("php", "php");
        agregar("kotlin", "kotlin");
        agregar("node.js", "node.js", "nodejs", "node js", "node");
        agregar("express.js", "express.js", "expressjs"); // "express" solo es una palabra común
        agregar("microservicios", "microservicios", "microservicio", "microservices");
        agregar("api rest", "api rest", "apis rest", "rest api", "rest apis", "restful",
                "servicio rest", "servicios rest");
        agregar("soap", "soap");
        agregar("swagger", "swagger", "openapi");
        agregar("sql", "sql");
        agregar("pl/sql", "pl/sql", "plsql");
        agregar("postgresql", "postgresql", "postgres");
        agregar("mysql", "mysql");
        agregar("sql server", "sql server");
        agregar("oracle", "oracle");
        agregar("mongodb", "mongodb");
        agregar("aws", "aws", "amazon web services");
        agregar("git", "git");
        agregar("docker", "docker");
        agregar("kubernetes", "kubernetes", "k8s");
        agregar("azure", "azure");
        agregar("google cloud", "google cloud", "gcp");
        agregar("linux", "linux");
        agregar("selenium", "selenium");
        agregar("cypress", "cypress");
        agregar("postman", "postman");
        agregar("jira", "jira");
        agregar("power bi", "power bi", "powerbi");
        agregar("airflow", "airflow");
        agregar("mage", "mage", "mage.ai", "mage ai");
        agregar("odoo", "odoo");
        agregar("ci/cd", "ci/cd", "integración continua");
        agregar("pruebas unitarias", "pruebas unitarias", "unit testing", "unit tests",
                "pruebas unitarias y de integración", "pruebas unitarias e integración");
        agregar("pruebas de integración", "pruebas de integración", "integration tests",
                "pruebas unitarias y de integración", "pruebas unitarias e integración");
        agregar("code review", "code review", "revisión de código");
        agregar("scrum", "scrum");
        agregar("kanban", "kanban");
        agregar("uml", "uml");
    }

    private static void agregar(String nombre, String... alias) {
        agregarRegex(nombre, String.join("|", List.of(alias).stream().map(Pattern::quote).toList()));
    }

    private static void agregarRegex(String nombre, String opciones) {
        CATALOGO.put(nombre, patron(opciones));
    }

    /** Sin letras ni números pegados: "java" no debe aparecer dentro de "javascript". */
    private static Pattern patron(String opciones) {
        return Pattern.compile("(?<![\\p{L}\\p{N}])(?:" + opciones + ")(?![\\p{L}\\p{N}#+])",
                Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    }

    /** Lleva lo que escribe la persona ("SpringBoot") al nombre del catálogo ("spring boot"). */
    public Set<String> normalizar(Set<String> habilidades) {
        Set<String> resultado = new TreeSet<>();
        for (String habilidad : habilidades) {
            String limpia = habilidad.strip().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
            List<String> conocidas = CATALOGO.entrySet().stream()
                    .filter(e -> e.getValue().matcher(limpia).matches())
                    .map(Map.Entry::getKey)
                    .toList();
            if (!conocidas.isEmpty()) {
                resultado.addAll(conocidas);
            } else if (!limpia.isEmpty()) {
                resultado.add(limpia);
            }
        }
        return resultado;
    }

    /** Además del catálogo, busca tal cual las habilidades propias que no están en él. */
    public Set<String> extraer(String texto, Set<String> propias) {
        Set<String> encontrados = extraer(texto);
        String limpio = texto.replaceAll("\\s+", " ");
        propias.stream()
                .filter(h -> !CATALOGO.containsKey(h) && patron(Pattern.quote(h)).matcher(limpio).find())
                .forEach(encontrados::add);
        return encontrados;
    }

    public Set<String> extraer(String texto) {
        Set<String> encontrados = new TreeSet<>();
        String limpio = texto.replaceAll("\\s+", " ");
        CATALOGO.forEach((nombre, patron) -> {
            if (patron.matcher(limpio).find()) {
                encontrados.add(nombre);
            }
        });
        return encontrados;
    }
}
