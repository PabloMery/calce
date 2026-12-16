package cl.calce.comparacion;

import cl.calce.modelo.BaseCv;
import java.util.List;
import java.util.regex.Pattern;

/** De qué trata una oferta, para decidir entre CV que mencionan lo mismo. */
public enum Cargo {
    PRUEBAS(List.of(BaseCv.QA, BaseCv.GENERAL, BaseCv.FULLSTACK)),
    DESARROLLO(List.of(BaseCv.FULLSTACK, BaseCv.GENERAL, BaseCv.QA)),
    OTRO(List.of(BaseCv.GENERAL, BaseCv.FULLSTACK, BaseCv.QA));

    private static final Pattern DE_PRUEBAS = palabras("qa|tester|testing|test|calidad|quality|pruebas");
    private static final Pattern DE_DESARROLLO = palabras(
            "desarrollador|desarrolladora|desarrollo|developer|programador|programadora|software"
                    + "|full ?-?stack|front ?-?end|back ?-?end");
    /** Alcanza para el título cuando viene al comienzo del texto; más abajo se nombra a otras áreas. */
    private static final int INICIO = 100;

    private final List<BaseCv> preferencia;

    Cargo(List<BaseCv> preferencia) {
        this.preferencia = preferencia;
    }

    public static Cargo de(String titulo, String texto) {
        String inicio = (titulo == null ? "" : titulo) + " " + texto.substring(0, Math.min(INICIO, texto.length()));
        if (DE_PRUEBAS.matcher(inicio).find()) return PRUEBAS;
        return DE_DESARROLLO.matcher(inicio).find() ? DESARROLLO : OTRO;
    }

    /** Mayor es mejor. */
    public int afinidad(BaseCv base) {
        return -preferencia.indexOf(base);
    }

    private static Pattern palabras(String opciones) {
        return Pattern.compile("(?<!\\p{L})(?:" + opciones + ")(?!\\p{L})",
                Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    }
}
