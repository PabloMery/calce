package cl.calce.comparacion;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;

public class Comparador {

    public record CvGuardado(long id, int versionPerfil, Set<String> cubre) { }

    /** cvReutilizable vacío significa que conviene generar un CV nuevo. */
    public record Resultado(Set<String> cumples, Set<String> teFalta, Optional<Long> cvReutilizable) { }

    public Resultado comparar(Set<String> requisitos, Set<String> habilidades,
                              int versionPerfil, List<CvGuardado> cvs) {
        Set<String> cumples = new TreeSet<>(requisitos);
        cumples.retainAll(habilidades);

        Set<String> teFalta = new TreeSet<>(requisitos);
        teFalta.removeAll(habilidades);

        // Si no hay nada en común, "cubrir todo" sería trivial: no se sugiere ningún CV
        Optional<Long> reutilizable = cumples.isEmpty() ? Optional.empty() : cvs.stream()
                .filter(cv -> cv.versionPerfil() == versionPerfil)
                .filter(cv -> cv.cubre().containsAll(cumples))
                .max(Comparator.comparingLong(CvGuardado::id))
                .map(CvGuardado::id);

        return new Resultado(cumples, teFalta, reutilizable);
    }
}
