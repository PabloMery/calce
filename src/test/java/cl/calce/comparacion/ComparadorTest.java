package cl.calce.comparacion;

import static org.junit.jupiter.api.Assertions.assertEquals;

import cl.calce.comparacion.Comparador.CvGuardado;
import cl.calce.comparacion.Comparador.Sugerencia;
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
    void sugiereElQueMencionaMasYDiceQueLeFalta() {
        var r = comparar(Set.of("java", "sql", "git", "docker"),
                new CvGuardado(7, Set.of("java", "sql"), 0), new CvGuardado(9, Set.of("java"), 0));

        assertEquals(Optional.of(new Sugerencia(7, Set.of("git"))), r.sugerencia());
    }

    @Test
    void enEmpateDecideElTipoDeCargoAunqueOtroSeaMasEnfocado() {
        var r = comparar(Set.of("java"),
                new CvGuardado(3, Set.of("java", "sql"), 0), new CvGuardado(9, Set.of("java"), -2));

        assertEquals(3, r.sugerencia().orElseThrow().cvId());
    }

    @Test
    void enEmpatePrefiereElMasEnfocado() {
        var r = comparar(Set.of("java"),
                new CvGuardado(3, Set.of("java"), 0), new CvGuardado(9, Set.of("java", "sql", "git"), 0));

        assertEquals(Optional.of(new Sugerencia(3, Set.of())), r.sugerencia());
    }

    @Test
    void siTambienEmpatanEnEsoEligeElMasNuevo() {
        var r = comparar(Set.of("java"),
                new CvGuardado(9, Set.of("java", "git"), 0), new CvGuardado(3, Set.of("java", "sql"), 0));

        assertEquals(9, r.sugerencia().orElseThrow().cvId());
    }

    @Test
    void sinCoincidenciasNoSugiereCv() {
        assertEquals(Optional.empty(),
                comparar(Set.of("docker"), new CvGuardado(7, Set.of("java"), 0)).sugerencia());
        assertEquals(Optional.empty(),
                comparar(Set.of("java"), new CvGuardado(7, Set.of("sql"), 0)).sugerencia());
    }

    private Comparador.Resultado comparar(Set<String> requisitos, CvGuardado... cvs) {
        return comparador.comparar(requisitos, habilidades, List.of(cvs));
    }
}
