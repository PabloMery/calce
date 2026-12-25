package cl.calce.servicio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import cl.calce.modelo.BaseCv;
import cl.calce.modelo.ContenidoCv;
import cl.calce.modelo.ContenidoCv.Entrada;
import cl.calce.modelo.ContenidoCv.Seccion;
import java.util.List;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

class PlantillaCvTest {

    private final ContenidoCv cv = conSecciones("ANA PÉREZ SOTO",
            new Seccion("PROYECTOS", null, null, List.of(new Entrada("App <demo>", null, List.of("Java & SQL", " ")))));

    private static ContenidoCv conSecciones(String nombre, Seccion... secciones) {
        return new ContenidoCv(nombre, null, null, List.of(secciones));
    }

    @Test
    void escapaLosCaracteresQueRomperianElHtml() {
        String html = PlantillaCv.html(cv);

        assertTrue(html.contains("App &lt;demo&gt;"));
        assertTrue(html.contains("<li>Java &amp; SQL</li>"));
    }

    @Test
    void juntaTodoElTextoDelCv() {
        assertTrue(PlantillaCv.textoPlano(cv).contains("Java & SQL"));
    }

    @Test
    void nombraElArchivoSinTildes() {
        assertEquals("CV_Ana_Perez_QA.pdf", PlantillaCv.nombreArchivo(cv, BaseCv.QA, null));
    }

    @Test
    void conDosNombresUsaElPrimerApellido() {
        assertEquals("CV_Ana_Perez_QA.pdf",
                PlantillaCv.nombreArchivo(conSecciones("ANA MARÍA PÉREZ SOTO"), BaseCv.QA, null));
    }

    @Test
    void nombraElArchivoSegunLaBase() {
        assertEquals("CV_Ana_Perez_FullStack.pdf", PlantillaCv.nombreArchivo(cv, BaseCv.FULLSTACK, null));
        assertEquals("CV_Ana_Perez_General.pdf", PlantillaCv.nombreArchivo(cv, BaseCv.GENERAL, null));
    }

    @Test
    void omiteLasLineasYSeccionesVacias() {
        String html = PlantillaCv.html(conSecciones("Ana", cv.secciones().getFirst(),
                new Seccion("EDUCACIÓN", List.of(" "), null, null)));

        assertEquals(2, html.split("<li>").length);
        assertFalse(html.contains("EDUCACIÓN"));
    }

    @Test
    void quitaLoQueElPdfNoAdmiteYConservaLosEmojis() {
        ContenidoCv raro = conSecciones("Ana\uFFFE \uD83D\u0001P\uD83D\uDE80");

        assertTrue(PlantillaCv.html(raro).contains("<h1>Ana P\uD83D\uDE80</h1>"));
        assertTrue(GeneradorPdf.generar(raro).length > 0);
    }

    @Test
    void unNombreMuyLargoNoAlargaElArchivo() {
        assertTrue(PlantillaCv.nombreArchivo(conSecciones("a".repeat(8000)), BaseCv.QA, null).length() < 100);
    }

    @Test
    void muchosPdfALaVezTerminanTodos() {
        long listos = IntStream.range(0, 12).parallel().filter(i -> GeneradorPdf.generar(cv).length > 0).count();
        assertEquals(12, listos);
    }

    @Test
    void exigeUnNombre() {
        assertThrows(IllegalArgumentException.class, () -> PlantillaCv.html(conSecciones(" ")));
    }

    @Test
    void elNombrePropioVaEnElArchivoSinCaracteresRiesgosos() {
        ContenidoCv cv = conSecciones("Ana Pérez");

        assertEquals("CV_Ana_Perez_Desarrollador_a_Web_Diseno.pdf",
                PlantillaCv.nombreArchivo(cv, BaseCv.QA, " Desarrollador/a Web: \"Diseño\" "));
        assertEquals("CV_Ana_Perez_QA.pdf", PlantillaCv.nombreArchivo(cv, BaseCv.QA, "***"));
    }
}
