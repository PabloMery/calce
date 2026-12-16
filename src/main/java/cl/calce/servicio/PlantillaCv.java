package cl.calce.servicio;

import cl.calce.modelo.BaseCv;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Convierte el contenido (JSON) de un CV en XHTML. Todos los CV comparten este diseño.
 * Claves: nombre, titulo, contacto[], secciones[]{titulo, parrafos[], categorias[], entradas[]}.
 */
public final class PlantillaCv {

    private PlantillaCv() { }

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
            """;

    public static String html(Map<String, Object> cv) {
        String nombre = texto(cv, "nombre");
        if (nombre.isBlank()) {
            throw new IllegalArgumentException("El CV necesita un nombre");
        }
        StringBuilder h = new StringBuilder("<!DOCTYPE html>\n<html xmlns=\"http://www.w3.org/1999/xhtml\">")
                .append("<head><title>").append(escapar("CV " + nombre)).append("</title>")
                .append("<style>").append(ESTILO).append("</style></head><body>");
        h.append("<h1>").append(escapar(nombre)).append("</h1>");
        h.append("<p class=\"titulo\">").append(escapar(texto(cv, "titulo"))).append("</p>");
        h.append("<p class=\"contacto\">").append(escapar(String.join("  |  ", textos(cv, "contacto"))))
                .append("</p>");

        for (Map<?, ?> seccion : objetos(cv, "secciones")) {
            h.append("<h2>").append(escapar(texto(seccion, "titulo"))).append("</h2>");
            for (String parrafo : textos(seccion, "parrafos")) {
                h.append("<p>").append(escapar(parrafo)).append("</p>");
            }
            for (Map<?, ?> categoria : objetos(seccion, "categorias")) {
                h.append("<p><b>").append(escapar(texto(categoria, "nombre"))).append(":</b> ")
                        .append(escapar(texto(categoria, "texto"))).append("</p>");
            }
            for (Map<?, ?> entrada : objetos(seccion, "entradas")) {
                h.append("<div class=\"entrada\"><p><b>").append(escapar(texto(entrada, "titulo"))).append("</b>");
                String detalle = texto(entrada, "detalle");
                if (!detalle.isBlank()) {
                    h.append(escapar("  |  " + detalle));
                }
                h.append("</p>");
                List<String> logros = textos(entrada, "logros");
                if (!logros.isEmpty()) {
                    h.append("<ul>");
                    logros.forEach(l -> h.append("<li>").append(escapar(l)).append("</li>"));
                    h.append("</ul>");
                }
                h.append("</div>");
            }
        }
        return h.append("</body></html>").toString();
    }

    /** Todo el texto visible, para detectar qué tecnologías menciona el CV. */
    public static String textoPlano(Object valor) {
        List<String> partes = new ArrayList<>();
        juntar(valor, partes);
        return String.join("\n", partes);
    }

    /**
     * Primer nombre y primer apellido: "Ana María Pérez Soto" da CV_Ana_Perez_QA.pdf.
     * Con cuatro palabras o más supone dos apellidos al final; con menos, usa las dos primeras.
     */
    public static String nombreArchivo(Map<String, Object> cv, BaseCv base) {
        String[] palabras = java.text.Normalizer.normalize(texto(cv, "nombre"), java.text.Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .split("[^A-Za-z0-9]+");
        StringBuilder archivo = new StringBuilder("CV");
        List<String> elegidas = palabras.length >= 4
                ? List.of(palabras[0], palabras[palabras.length - 2])
                : List.of(palabras).subList(0, Math.min(2, palabras.length));
        for (String palabra : elegidas) {
            if (!palabra.isEmpty()) {
                archivo.append('_').append(Character.toUpperCase(palabra.charAt(0)))
                        .append(palabra.substring(1).toLowerCase(java.util.Locale.ROOT));
            }
        }
        String rol = switch (base) {
            case QA -> "QA";
            case FULLSTACK -> "FullStack";
            case GENERAL -> "General";
        };
        return archivo.append('_').append(rol).append(".pdf").toString();
    }

    private static void juntar(Object valor, List<String> partes) {
        if (valor instanceof String s) {
            partes.add(s);
        } else if (valor instanceof Map<?, ?> m) {
            m.values().forEach(v -> juntar(v, partes));
        } else if (valor instanceof List<?> l) {
            l.forEach(v -> juntar(v, partes));
        }
    }

    private static String texto(Map<?, ?> mapa, String clave) {
        Object valor = mapa.get(clave);
        if (valor == null) return "";
        if (valor instanceof String s) return s;
        throw new IllegalArgumentException("'" + clave + "' debe ser un texto");
    }

    private static List<?> lista(Map<?, ?> mapa, String clave) {
        Object valor = mapa.get(clave);
        if (valor == null) return List.of();
        if (valor instanceof List<?> l) return l;
        throw new IllegalArgumentException("'" + clave + "' debe ser una lista");
    }

    private static List<String> textos(Map<?, ?> mapa, String clave) {
        return lista(mapa, clave).stream().map(v -> {
            if (v instanceof String s) return s;
            throw new IllegalArgumentException("'" + clave + "' solo admite textos");
        }).toList();
    }

    private static List<Map<?, ?>> objetos(Map<?, ?> mapa, String clave) {
        List<Map<?, ?>> resultado = new ArrayList<>();
        for (Object v : lista(mapa, clave)) {
            if (!(v instanceof Map<?, ?> m)) {
                throw new IllegalArgumentException("'" + clave + "' solo admite objetos");
            }
            resultado.add(m);
        }
        return resultado;
    }

    private static String escapar(String s) {
        return s.replaceAll("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F]", "")
                .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("  ", "\u00a0 "); // conserva los dobles espacios junto a "|"
    }
}
