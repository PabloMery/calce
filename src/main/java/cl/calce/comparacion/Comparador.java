package cl.calce.comparacion;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;

public class Comparador {

    /** afinidad: cuánto corresponde su tipo al cargo; mayor es mejor. */
    public record CvGuardado(long id, Set<String> cubre, int afinidad) { }

    /** El CV más cercano y lo que tienes, la oferta pide y ese CV no menciona. */
    public record Sugerencia(long cvId, Set<String> faltan) { }

    /** Sin sugerencia: ningún CV menciona algo de lo que cumples. */
    public record Resultado(Set<String> cumples, Set<String> teFalta, Optional<Sugerencia> sugerencia) { }

    public Resultado comparar(Set<String> requisitos, Set<String> habilidades, List<CvGuardado> cvs) {
        Set<String> cumples = comunes(requisitos, habilidades);

        // Gana el que menciona más de lo que cumples; luego, el del tipo del cargo, el más enfocado y el más nuevo
        Optional<Sugerencia> sugerencia = cvs.stream()
                .filter(cv -> !comunes(cumples, cv.cubre()).isEmpty())
                .max(Comparator.comparingInt((CvGuardado cv) -> comunes(cumples, cv.cubre()).size())
                        .thenComparingInt(CvGuardado::afinidad)
                        .thenComparing(cv -> sin(cv.cubre(), requisitos).size(), Comparator.reverseOrder())
                        .thenComparingLong(CvGuardado::id))
                .map(cv -> new Sugerencia(cv.id(), sin(cumples, cv.cubre())));

        return new Resultado(cumples, sin(requisitos, habilidades), sugerencia);
    }

    private static Set<String> comunes(Set<String> a, Set<String> b) {
        Set<String> resultado = new TreeSet<>(a);
        resultado.retainAll(b);
        return resultado;
    }

    private static Set<String> sin(Set<String> a, Set<String> b) {
        Set<String> resultado = new TreeSet<>(a);
        resultado.removeAll(b);
        return resultado;
    }
}
