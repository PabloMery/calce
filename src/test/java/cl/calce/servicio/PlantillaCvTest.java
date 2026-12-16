package cl.calce.servicio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import cl.calce.modelo.BaseCv;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class PlantillaCvTest {

    private final Map<String, Object> cv = Map.of(
            "nombre", "ANA PÉREZ SOTO",
            "secciones", List.of(Map.of(
                    "titulo", "PROYECTOS",
                    "entradas", List.of(Map.of("titulo", "App <demo>", "logros", List.of("Java & SQL"))))));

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
        assertEquals("CV_Ana_Perez_QA.pdf", PlantillaCv.nombreArchivo(cv, BaseCv.QA));
    }

    @Test
    void conDosNombresUsaElPrimerApellido() {
        assertEquals("CV_Ana_Perez_QA.pdf",
                PlantillaCv.nombreArchivo(Map.of("nombre", "ANA MARÍA PÉREZ SOTO"), BaseCv.QA));
    }

    @Test
    void nombraElArchivoSegunLaBase() {
        assertEquals("CV_Ana_Perez_FullStack.pdf", PlantillaCv.nombreArchivo(cv, BaseCv.FULLSTACK));
        assertEquals("CV_Ana_Perez_General.pdf", PlantillaCv.nombreArchivo(cv, BaseCv.GENERAL));
    }

    @Test
    void rechazaContenidoMalFormado() {
        assertThrows(IllegalArgumentException.class, () -> PlantillaCv.html(Map.of()));
        assertThrows(IllegalArgumentException.class,
                () -> PlantillaCv.html(Map.of("nombre", "Ana", "secciones", "texto suelto")));
    }
}
