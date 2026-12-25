package cl.calce.servicio;

import cl.calce.modelo.BaseCv;
import cl.calce.modelo.ContenidoCv;
import cl.calce.modelo.ContenidoCv.Categoria;
import cl.calce.modelo.ContenidoCv.Entrada;
import cl.calce.modelo.ContenidoCv.Seccion;
import java.util.ArrayList;
import java.util.List;

/** Convierte el contenido de un CV en XHTML. Todos los CV comparten este diseño. */
public final class PlantillaCv {

    private PlantillaCv() { }

    /** Un CV real tiene menos de 20.000 letras; más que esto haría trabajar de más al motor. */
    private static final int LETRAS_MAXIMO = 50_000;
    private static final int HTML_MAXIMO = 100_000;

    private static final String ESTILO = """
            @page { size: letter; margin: 0.45in 0.6in; }
            body { font-family: Helvetica, sans-serif; font-size: 9.8pt; line-height: 1.15; color: #000; margin: 0; }
            h1 { font-size: 17pt; text-align: center; margin: 0; }
            .titulo { font-size: 11pt; text-align: center; margin: 1pt 0; }
            .contacto { font-size: 8.8pt; text-align: center; margin: 0; }
            h2 { font-size: 11pt; border-bottom: 0.8pt solid #444; margin: 6pt 0 3pt; page-break-after: avoid; }
            p { margin: 0 0 1pt; }
            ul { margin: 1pt 0 4pt; padding-left: 16pt; }
            .entrada { page-break-inside: avoid; }
            /* solo la vista previa: en el PDF los márgenes los pone @page */
            @media screen { body { margin: 0.45in 0.6in; background: #fff; } }
            """;

    public static String html(ContenidoCv cv) {
        String nombre = cv.nombre();
        if (nombre.isBlank()) {
            throw new IllegalArgumentException("El CV necesita un nombre");
        }
        // el HTML omite las secciones vacías, pero también se busca en ellas
        if (textoPlano(cv).length() > LETRAS_MAXIMO) {
            throw new IllegalArgumentException("El CV es demasiado largo");
        }
        StringBuilder h = new StringBuilder("<!DOCTYPE html>\n<html xmlns=\"http://www.w3.org/1999/xhtml\">")
                .append("<head><title>").append(escapar("CV " + nombre)).append("</title>")
                .append("<style>").append(ESTILO).append("</style></head><body>");
        h.append("<h1>").append(escapar(nombre)).append("</h1>");
        h.append("<p class=\"titulo\">").append(escapar(cv.titulo())).append("</p>");
        h.append("<p class=\"contacto\">").append(escapar(String.join("  |  ", cv.contacto())))
                .append("</p>");

        for (Seccion seccion : cv.secciones()) {
            if (seccion.parrafos().isEmpty() && seccion.categorias().isEmpty() && seccion.entradas().isEmpty()) {
                continue; // un título sin nada debajo no va en el PDF
            }
            h.append("<h2>").append(escapar(seccion.titulo())).append("</h2>");
            for (String parrafo : seccion.parrafos()) {
                h.append("<p>").append(escapar(parrafo)).append("</p>");
            }
            for (Categoria categoria : seccion.categorias()) {
                h.append("<p><b>").append(escapar(categoria.nombre())).append(":</b> ")
                        .append(escapar(categoria.texto())).append("</p>");
            }
            for (Entrada entrada : seccion.entradas()) {
                h.append("<div class=\"entrada\"><p><b>").append(escapar(entrada.titulo())).append("</b>");
                if (!entrada.detalle().isBlank()) {
                    h.append(escapar("  |  " + entrada.detalle()));
                }
                h.append("</p>");
                if (!entrada.logros().isEmpty()) {
                    h.append("<ul>");
                    entrada.logros().forEach(l -> h.append("<li>").append(escapar(l)).append("</li>"));
                    h.append("</ul>");
                }
                h.append("</div>");
            }
        }
        if (h.length() > HTML_MAXIMO) {
            throw new IllegalArgumentException("El CV es demasiado largo");
        }
        return h.append("</body></html>").toString();
    }

    /** Todo el texto visible, para detectar qué tecnologías menciona el CV. */
    public static String textoPlano(ContenidoCv cv) {
        List<String> partes = new ArrayList<>(List.of(cv.nombre(), cv.titulo()));
        partes.addAll(cv.contacto());
        for (Seccion seccion : cv.secciones()) {
            partes.add(seccion.titulo());
            partes.addAll(seccion.parrafos());
            seccion.categorias().forEach(c -> partes.addAll(List.of(c.nombre(), c.texto())));
            seccion.entradas().forEach(e -> {
                partes.addAll(List.of(e.titulo(), e.detalle()));
                partes.addAll(e.logros());
            });
        }
        return String.join("\n", partes);
    }

    /**
     * Primer nombre y primer apellido: "Ana María Pérez Soto" da CV_Ana_Perez_QA.pdf.
     * Con cuatro palabras o más supone dos apellidos al final; con menos, usa las dos primeras.
     * Si el CV tiene nombre propio, va en lugar del tipo: CV_Ana_Perez_Desarrollador_Web.pdf.
     */
    public static String nombreArchivo(ContenidoCv cv, BaseCv base, String propio) {
        String[] palabras = sinTildes(cv.nombre()).split("[^A-Za-z0-9]+");
        StringBuilder archivo = new StringBuilder("CV");
        List<String> elegidas = palabras.length >= 4
                ? List.of(palabras[0], palabras[palabras.length - 2])
                : List.of(palabras).subList(0, Math.min(2, palabras.length));
        for (String palabra : elegidas) {
            if (!palabra.isEmpty()) {
                archivo.append('_').append(Character.toUpperCase(palabra.charAt(0)))
                        .append(palabra.substring(1, Math.min(40, palabra.length())).toLowerCase(java.util.Locale.ROOT));
            }
        }
        String rol = switch (base) {
            case QA -> "QA";
            case FULLSTACK -> "FullStack";
            case GENERAL -> "General";
        };
        String fin = propio == null ? "" : sinTildes(propio).replaceAll("[^A-Za-z0-9]+", "_").replaceAll("^_|_$", "");
        return archivo.append('_').append(fin.isEmpty() ? rol : fin).append(".pdf").toString();
    }

    private static String sinTildes(String texto) {
        return java.text.Normalizer.normalize(texto, java.text.Normalizer.Form.NFD).replaceAll("\\p{M}", "");
    }

    private static String escapar(String s) {
        // fuera lo que XML no admite (control, U+FFFE, medio emoji): el PDF no se podría generar
        return s.replaceAll("[^\\t\\n\\r\\x20-\\x{D7FF}\\x{E000}-\\x{FFFD}\\x{10000}-\\x{10FFFF}]", "")
                .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("  ", "\u00a0 "); // conserva los dobles espacios junto a "|"
    }
}
