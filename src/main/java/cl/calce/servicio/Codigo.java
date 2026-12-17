package cl.calce.servicio;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.Locale;

/** Códigos como CALCE-7K2QM-…: 100 bits al azar, así que ni se repiten ni se pueden adivinar. */
public final class Codigo {

    // sin I, L, O ni U, que se confunden al copiarlas
    private static final String LETRAS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    private static final SecureRandom AZAR = new SecureRandom();

    private Codigo() { }

    public static String nuevo() {
        StringBuilder codigo = new StringBuilder("CALCE");
        for (int i = 0; i < 20; i++) {
            if (i % 5 == 0) codigo.append('-');
            codigo.append(LETRAS.charAt(AZAR.nextInt(LETRAS.length())));
        }
        return codigo.toString();
    }

    /** La misma aunque se escriba en minúsculas, sin guiones o confundiendo O con 0. */
    public static String huella(String codigo) {
        String limpio = codigo.toUpperCase(Locale.ROOT).replaceAll("[^0-9A-Z]", "")
                .replace('O', '0').replace('I', '1').replace('L', '1');
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(limpio.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e); // Java siempre lo incluye
        }
    }
}
