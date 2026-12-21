package cl.calce.servicio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import cl.calce.modelo.ContenidoCv;
import cl.calce.modelo.ContenidoCv.Categoria;
import cl.calce.modelo.ContenidoCv.Entrada;
import cl.calce.modelo.ContenidoCv.Seccion;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class ImportadorCvTest {

    private static final String ENCABEZADO = "(encabezado)";

    private final ImportadorCv importador = new ImportadorCv();

    /** Los encabezados esperados de cada CV de prueba, en orden. */
    private static final String[] ARCHIVOS = {"mayusculas", "barras", "linkedin"};
    private static final List<List<String>> ENCABEZADOS = List.of(
            List.of("PERFIL", "EXPERIENCIA", "EDUCACIÓN", "HABILIDADES", "CERTIFICACIONES"),
            List.of("Resumen", "Experiencia", "Educación", "Habilidades", "Idiomas"),
            List.of("Summary", "Experience", "Education", "Skills", "Languages"));

    @ParameterizedTest
    @CsvSource({"0", "1", "2"})
    void ubicaCadaLineaEnSuSeccion(int i) throws IOException {
        String texto = leer(ARCHIVOS[i]);
        double fraccion = fraccionBienUbicada(importador.importar(texto), texto, ENCABEZADOS.get(i));
        assertTrue(fraccion >= 0.8, ARCHIVOS[i] + ": solo " + fraccion);
    }

    @ParameterizedTest
    @CsvSource({"0", "1", "2"})
    void nuncaInventaTexto(int i) throws IOException {
        String texto = leer(ARCHIVOS[i]);
        String original = texto.replaceAll("\\s+", " ");
        for (String t : textos(importador.importar(texto))) {
            for (String trozo : t.split(" \\| ")) { // el detalle une trozos literales con " | "
                assertTrue(original.contains(trozo), "No está en el original: " + trozo);
            }
        }
    }

    @Test
    void ordenaLasEntradasDeUnaCopiaDeLinkedin() throws IOException {
        ContenidoCv cv = importador.importar(leer("linkedin"));

        assertTrue(cv.contacto().contains("Santiago, Chile"));
        assertEquals(List.of(
                new Entrada("QA Engineer", "Empresa Ficticia S.A. | January 2022 - Present (2 years) | Santiago, Chile",
                        List.of("Designed API test suites and automated regression checks.")),
                new Entrada("Junior Tester", "Soluciones Ejemplo Ltda. | March 2021 - December 2021 (10 months)",
                        List.of("Ran manual regression tests."))), seccion(cv, "Experience").entradas());
        assertEquals(List.of(new Entrada("Bachelor's Degree, Computer Engineering",
                "Universidad Ficticia | 2016 - 2020", List.of())), seccion(cv, "Education").entradas());
    }

    @Test
    void ordenaLasEntradasDeUnCvConBarras() throws IOException {
        ContenidoCv cv = importador.importar(leer("barras"));

        assertEquals(List.of(
                new Entrada("Desarrolladora Full Stack", "Empresa Ficticia S.A. | 2022 – 2024",
                        List.of("Construí APIs con Spring Boot", "Implementé pantallas en React")),
                new Entrada("Practicante de Desarrollo", "Soluciones Ejemplo Ltda. | 2021 – 2022",
                        List.of("Corregí errores en un sistema de inventario"))),
                seccion(cv, "Experiencia").entradas());
        assertEquals(List.of(new Entrada("Ingeniería en Informática", "Universidad Ficticia | 2016 – 2020", List.of())),
                seccion(cv, "Educación").entradas());
    }

    @Test
    void sinEncabezadosTodoQuedaComoParrafos() {
        ContenidoCv cv = importador.importar("Trabajé en pruebas de APIs\ny automatización.\n\n"
                + "- Estudié informática\n- Hablo inglés");

        assertEquals("Trabajé en pruebas de APIs", cv.nombre());
        assertEquals("y automatización.", cv.titulo());
        assertEquals(1, cv.secciones().size());
        assertEquals("", cv.secciones().get(0).titulo());
        assertEquals(List.of("Estudié informática", "Hablo inglés"), cv.secciones().get(0).parrafos());
    }

    @Test
    void partePorBarrasElNombreElTituloYElContacto() {
        ContenidoCv cv = importador.importar(
                "Ana Pérez\nQA Senior\nSantiago | ana@ejemplo.cl · +56 9 0000 0000\nwww.ejemplo.cl/ana");

        assertEquals("Ana Pérez", cv.nombre());
        assertEquals("QA Senior", cv.titulo());
        assertEquals(List.of("Santiago", "ana@ejemplo.cl", "+56 9 0000 0000", "www.ejemplo.cl/ana"), cv.contacto());
    }

    @Test
    void unNombreEnMayusculasNoEsUnEncabezado() {
        ContenidoCv cv = importador.importar("ANA PÉREZ\nINGENIERA QA\nEXPERIENCIA\nQA, Empresa");

        assertEquals("ANA PÉREZ", cv.nombre());
        assertEquals("INGENIERA QA", cv.titulo());
        assertEquals("EXPERIENCIA", cv.secciones().get(0).titulo());
    }

    @Test
    void separaEntradasLogrosYDetalle() {
        ContenidoCv cv = importador.importar("Ana\n\nExperience\nCargo | Empresa | 2022 – 2024\n• Hizo algo\n"
                + "• Hizo otra cosa\n• \nOtro cargo\nEnero 2020 - Presente\n- Un logro\n\nProyectos\n- Suelto");

        List<Entrada> entradas = cv.secciones().get(0).entradas();
        assertEquals(new Entrada("Cargo", "Empresa | 2022 – 2024", List.of("Hizo algo", "Hizo otra cosa")),
                entradas.get(0));
        assertEquals(new Entrada("Otro cargo", "Enero 2020 - Presente", List.of("Un logro")), entradas.get(1));
        assertEquals(new Entrada("", "", List.of("Suelto")), cv.secciones().get(1).entradas().get(0));
    }

    @Test
    void lasHabilidadesConEtiquetaSonCategorias() {
        ContenidoCv cv = importador.importar("Ana\n\nSkills:\nLenguajes: Java, SQL\n• Otra cosa\nhttps://ejemplo.cl");

        Seccion s = cv.secciones().get(0);
        assertEquals("Skills", s.titulo());
        assertEquals(List.of(new Categoria("Lenguajes", "Java, SQL")), s.categorias());
        assertEquals(List.of("Otra cosa", "https://ejemplo.cl"), s.parrafos());
    }

    @Test
    void unBloqueEsUnSoloParrafo() {
        ContenidoCv cv = importador.importar("Ana\n\nResumen\nPrimera línea\nsegunda línea\n\nOtro bloque");

        assertEquals(List.of("Primera línea segunda línea", "Otro bloque"), cv.secciones().get(0).parrafos());
    }

    /** Fracción de las líneas con contenido que quedaron en la sección que les corresponde. */
    private static double fraccionBienUbicada(ContenidoCv cv, String texto, List<String> encabezados) {
        int bien = 0;
        int total = 0;
        String grupo = ENCABEZADO;
        for (String bruta : texto.split("\\R")) {
            String linea = bruta.strip();
            if (linea.isEmpty()) continue;
            if (encabezados.contains(linea.replaceAll(":$", ""))) {
                grupo = linea.replaceAll(":$", "");
                continue;
            }
            total++;
            Set<String> palabras = Set.copyOf(List.of(palabras(textos(cv, grupo))));
            if (Stream.of(palabras(linea)).allMatch(palabras::contains)) {
                bien++;
            }
        }
        return (double) bien / total;
    }

    private static String[] palabras(String texto) {
        return texto.replaceAll("[^\\p{L}\\p{N}\\s]", "").strip().split("\\s+");
    }

    /** Todo el texto de un grupo: el encabezado del CV (con lo previo sin título) o una sección. */
    private static String textos(ContenidoCv cv, String grupo) {
        var partes = new ArrayList<String>();
        for (Seccion s : cv.secciones()) {
            if (grupo.equals(ENCABEZADO) ? s.titulo().isEmpty() : s.titulo().equals(grupo)) partes.addAll(textos(s));
        }
        if (grupo.equals(ENCABEZADO)) {
            partes.add(cv.nombre());
            partes.add(cv.titulo());
            partes.addAll(cv.contacto());
        }
        return String.join(" ", partes);
    }

    private static List<String> textos(ContenidoCv cv) {
        var todos = new ArrayList<String>(List.of(cv.nombre(), cv.titulo()));
        todos.addAll(cv.contacto());
        for (Seccion s : cv.secciones()) {
            todos.add(s.titulo());
            todos.addAll(textos(s));
        }
        return todos;
    }

    private static List<String> textos(Seccion s) {
        var todos = new ArrayList<>(s.parrafos());
        s.categorias().forEach(c -> todos.addAll(List.of(c.nombre(), c.texto())));
        s.entradas().forEach(e -> {
            todos.addAll(List.of(e.titulo(), e.detalle()));
            todos.addAll(e.logros());
        });
        return todos;
    }

    private static Seccion seccion(ContenidoCv cv, String titulo) {
        return cv.secciones().stream().filter(s -> s.titulo().equals(titulo)).findFirst().orElseThrow();
    }

    private static String leer(String archivo) throws IOException {
        try (var in = ImportadorCvTest.class.getResourceAsStream("/cv-importar/" + archivo + ".txt")) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
