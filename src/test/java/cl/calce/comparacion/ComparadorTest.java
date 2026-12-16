package cl.calce.comparacion;

import static org.junit.jupiter.api.Assertions.assertEquals;

import cl.calce.comparacion.Comparador.CvGuardado;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Test;

class ComparadorTest {

    private final Comparador comparador = new Comparador();
    private final Set<String> habilidades = Set.of("java", "sql", "git");

    @Test
    void separaLoQueCumplesDeLoQueFalta() {
        var r = comparador.comparar(Set.of("java", "docker"), habilidades, List.of());

        assertEquals(Set.of("java"), r.cumples());
        assertEquals(Set.of("docker"), r.teFalta());
    }

    @Test
    void reutilizaUnCvAunqueLaOfertaPidaAlgoQueNoTienes() {
        var cv = new CvGuardado(7, Set.of("java", "sql"));

        var r = comparador.comparar(Set.of("java", "sql", "docker"), habilidades, List.of(cv));

        assertEquals(Optional.of(7L), r.cvReutilizable());
    }

    @Test
    void noReutilizaUnCvQueOmiteAlgoQueSiTienes() {
        var cv = new CvGuardado(7, Set.of("java"));

        var r = comparador.comparar(Set.of("java", "sql"), habilidades, List.of(cv));

        assertEquals(Optional.empty(), r.cvReutilizable());
    }

    @Test
    void sinCoincidenciasNoSugiereCv() {
        var cv = new CvGuardado(7, Set.of("java"));

        var r = comparador.comparar(Set.of("docker"), habilidades, List.of(cv));

        assertEquals(Optional.empty(), r.cvReutilizable());
    }

    @Test
    void entreVariosQueSirvenEligeElMasNuevo() {
        var cvs = List.of(new CvGuardado(3, Set.of("java")), new CvGuardado(9, Set.of("java")));

        var r = comparador.comparar(Set.of("java"), habilidades, cvs);

        assertEquals(Optional.of(9L), r.cvReutilizable());
    }
}
