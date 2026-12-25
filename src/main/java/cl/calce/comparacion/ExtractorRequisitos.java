package cl.calce.comparacion;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Reconoce en el texto de una oferta las tecnologías de un catálogo. No usa IA. */
public class ExtractorRequisitos {

    private static final Map<String, Pattern> CATALOGO = new LinkedHashMap<>();

    // Elegido según lo que piden 600 ofertas de TI (README). Lo que también es una palabra común
    // lleva (?-i:...), que exige esas mayúsculas, o queda fuera: Go, Cursor, C, R.
    static {
        // Lenguajes
        agregar("java", "java8", "java11", "java17", "java21");
        agregar("c#");
        agregar("c++");
        agregar("python");
        agregar("javascript");
        agregar("typescript");
        agregar("php");
        agregar("kotlin");
        agregar("golang");
        agregarRegex("ruby", "ruby(?! on rails)");
        agregarRegex("swift", "(?-i:Swift)");
        agregar("bash");
        agregar("powershell");

        // Backend
        agregarRegex("spring", "spring(?![ -]?boot)");
        agregar("spring boot", "springboot", "spring-boot");
        agregar("hibernate");
        agregar("jpa");
        agregar("maven");
        agregar("quarkus");
        agregar("weblogic");
        agregar(".net", "asp.net", "dotnet");
        agregar("blazor");
        agregar("entity framework");
        agregar("django");
        agregar("fastapi", "fast api");
        agregar("flask");
        agregar("node.js", "nodejs", "node js", "node");
        agregar("express.js", "expressjs"); // "express" solo es una palabra común
        agregar("nestjs", "nest.js");
        agregar("laravel");
        agregar("ruby on rails");
        agregar("microservicios", "microservicio", "microservices");
        agregarRegex("api rest", "apis? rest|rest apis?|restful|servicios? rest|(?-i:REST)(?! assured)");
        agregar("graphql");
        agregar("grpc");
        agregar("soap");
        agregar("swagger", "openapi");
        agregar("jwt");
        agregar("oauth", "oauth2", "oauth 2.0", "oauth 2");

        // Frontend, móvil y sitios
        agregar("html", "html5");
        agregar("css", "css3");
        // Saber React no es saber React Native: son requisitos distintos
        agregarRegex("react", "react(?:\\.js|js| js)?(?! native)");
        agregar("react native");
        agregar("next.js", "nextjs");
        agregar("redux");
        agregar("angular", "angularjs");
        agregar("vue", "vue.js", "vuejs");
        agregarRegex("astro", "(?-i:Astro)");
        agregar("vite");
        agregar("jquery");
        agregar("bootstrap");
        agregar("tailwind", "tailwindcss", "tailwind css");
        agregar("figma");
        agregar("android");
        agregar("ios");
        agregar("flutter");
        agregar("ionic");
        agregar("wordpress");
        agregar("shopify");
        agregar("woocommerce");
        agregar("google analytics", "ga4");
        agregar("google tag manager", "gtm");

        // Bases de datos
        agregar("sql");
        agregar("nosql", "no sql", "no-sql");
        agregar("pl/sql", "plsql");
        agregar("postgresql", "postgres");
        agregar("mysql");
        agregar("mariadb");
        agregar("sql server");
        agregar("oracle");
        agregar("mongodb");
        agregar("redis");
        agregar("dynamodb");
        agregar("elasticsearch");
        agregar("firebase", "firestore");
        agregar("supabase");

        // Datos
        agregarRegex("excel", "(?-i:Excel|EXCEL)");
        agregar("power bi", "powerbi");
        agregar("tableau");
        agregarRegex("looker", "looker(?: studio)?");
        agregar("etl", "etls", "elt");
        agregar("data warehouse", "datawarehouse");
        agregar("data lake", "datalake");
        agregar("snowflake");
        agregar("redshift");
        agregar("bigquery", "big query");
        agregar("databricks");
        agregarRegex("spark", "pyspark|apache spark|(?-i:Spark)");
        agregar("dbt");
        agregar("pandas");
        agregar("kafka");
        agregar("rabbitmq");
        agregar("airflow");
        agregar("mage", "mage.ai", "mage ai");

        // Inteligencia artificial
        agregar("machine learning");
        agregar("llm", "llms");
        agregarRegex("rag", "(?-i:RAG)");
        agregar("langchain");
        agregar("langgraph");
        agregar("openai");
        agregar("claude");
        agregar("gemini");
        agregar("copilot", "github copilot");
        // "agentes" solo también son personas: debe ir junto a IA
        agregarRegex("agentes de ia", "agentes? (?:de |con )?(?:ia|ai|inteligencia artificial)|ai agents?"
                + "|ia(?:/ml)?(?:,| y) agentes");
        agregar("mcp");
        agregar("prompt engineering");

        // Nube, operación y seguridad
        agregar("aws", "amazon web services");
        agregar("aws lambda", "aws lambdas", "lambda", "lambdas");
        agregar("s3");
        agregar("ec2");
        agregarRegex("aws glue", "aws glue|(?-i:Glue)");
        agregar("cloudformation");
        agregarRegex("azure", "azure(?! devops)");
        agregar("google cloud", "gcp");
        agregar("serverless");
        agregar("api gateway");
        agregar("linux");
        agregar("windows server");
        agregar("active directory");
        agregar("vmware");
        agregar("docker");
        agregar("kubernetes", "k8s");
        agregar("openshift");
        agregarRegex("helm", "(?-i:Helm)");
        agregar("terraform");
        agregar("ansible");
        agregar("nginx");
        agregar("prometheus");
        agregar("grafana");
        agregar("datadog");
        agregar("owasp");
        agregar("siem");
        agregar("git");
        agregarRegex("github", "github(?! actions| copilot)");
        agregar("gitlab");
        agregar("bitbucket");
        agregar("ci/cd", "ci / cd", "ci-cd", "integración continua");
        agregar("github actions");
        agregar("jenkins");
        agregar("azure devops");

        // Pruebas y calidad
        agregar("pruebas unitarias", "test unitarios", "tests unitarios", "unit testing", "unit tests",
                "pruebas unitarias y de integración", "pruebas unitarias e integración");
        agregar("pruebas de integración", "integration tests",
                "pruebas unitarias y de integración", "pruebas unitarias e integración");
        agregar("pruebas funcionales", "pruebas funcionales y de regresión");
        agregar("pruebas de regresión", "pruebas funcionales y de regresión");
        agregar("planes de prueba", "planes de pruebas", "plan de pruebas", "plan de prueba", "test plan", "test plans");
        agregar("pruebas automatizadas", "automatización de pruebas", "test automation");
        agregar("selenium");
        agregar("cypress");
        agregar("playwright");
        agregar("appium");
        agregar("cucumber");
        agregar("postman");
        agregar("soapui");
        agregar("jmeter");
        agregar("junit");
        agregar("jest");
        agregar("pytest");
        agregar("testrail");
        agregar("sonarqube");
        agregar("code review", "code reviews", "revisión de código", "revisiones de código");

        // Diseño y forma de trabajo
        agregarRegex("solid", "(?-i:SOLID)");
        agregar("clean code", "código limpio");
        agregar("patrones de diseño", "design patterns");
        agregar("arquitectura hexagonal");
        agregar("tdd");
        agregar("uml");
        agregar("scrum");
        agregar("kanban");
        agregar("jira");
        agregar("confluence");

        // Sistemas de empresa y automatización
        agregarRegex("sap", "(?-i:SAP)");
        agregar("odoo");
        agregar("salesforce");
        agregar("servicenow");
        agregar("rpa");
        agregar("uipath");
        agregar("blue prism");
        agregar("power automate");
        agregar("power platform");
        agregar("n8n");
    }

    private static void agregar(String nombre, String... alias) {
        agregarRegex(nombre, Stream.concat(Stream.of(nombre), Stream.of(alias))
                .map(Pattern::quote).collect(Collectors.joining("|")));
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
        String minusculas = limpio.toLowerCase(Locale.ROOT); // descarta rápido lo que no está, antes de la expresión
        propias.stream()
                .filter(h -> !CATALOGO.containsKey(h) && minusculas.contains(h.toLowerCase(Locale.ROOT))
                        && patron(Pattern.quote(h)).matcher(limpio).find())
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
