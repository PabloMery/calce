package cl.calce.comparacion;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;

/** Reconoce en el texto de una oferta las tecnologías de un catálogo. No usa IA. */
public class ExtractorRequisitos {

    private static final Map<String, Pattern> CATALOGO = new LinkedHashMap<>();

    static {
        agregar("java", "java");
        agregar("spring boot", "spring boot", "springboot");
        agregar("c#", "c#");
        agregar(".net", ".net", "asp.net", "dotnet");
        agregar("python", "python");
        agregar("javascript", "javascript");
        agregar("typescript", "typescript");
        agregar("react", "react", "react.js", "react native");
        agregar("node.js", "node.js", "nodejs");
        agregar("api rest", "api rest", "apis rest", "rest api", "rest apis", "restful");
        agregar("sql", "sql");
        agregar("postgresql", "postgresql", "postgres");
        agregar("mongodb", "mongodb");
        agregar("git", "git");
        agregar("docker", "docker");
        agregar("ci/cd", "ci/cd", "integración continua");
        agregar("pruebas unitarias", "pruebas unitarias", "unit testing", "unit tests",
                "pruebas unitarias y de integración");
        agregar("pruebas de integración", "pruebas de integración", "integration tests",
                "pruebas unitarias y de integración");
        agregar("code review", "code review", "revisión de código");
        agregar("scrum", "scrum");
    }

    private static void agregar(String nombre, String... alias) {
        String opciones = String.join("|", List.of(alias).stream().map(Pattern::quote).toList());
        // Sin letras ni números pegados: "java" no debe aparecer dentro de "javascript"
        CATALOGO.put(nombre, Pattern.compile(
                "(?<![\\p{L}\\p{N}])(?:" + opciones + ")(?![\\p{L}\\p{N}#+])",
                Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE));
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
