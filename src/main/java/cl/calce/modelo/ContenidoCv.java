package cl.calce.modelo;

import java.util.List;

/** Lo que dice un CV. Se guarda como JSON; lo que falta queda vacío, nunca nulo. */
public record ContenidoCv(String nombre, String titulo, List<String> contacto, List<Seccion> secciones) {

    public record Seccion(String titulo, List<String> parrafos, List<Categoria> categorias,
                          List<Entrada> entradas) {
        public Seccion {
            titulo = oVacio(titulo);
            parrafos = textos(parrafos);
            categorias = lista(categorias);
            entradas = lista(entradas);
        }
    }

    public record Categoria(String nombre, String texto) {
        public Categoria {
            nombre = oVacio(nombre);
            texto = oVacio(texto);
        }
    }

    public record Entrada(String titulo, String detalle, List<String> logros) {
        public Entrada {
            titulo = oVacio(titulo);
            detalle = oVacio(detalle);
            logros = textos(logros);
        }
    }

    public ContenidoCv {
        nombre = oVacio(nombre);
        titulo = oVacio(titulo);
        contacto = textos(contacto);
        secciones = lista(secciones);
    }

    private static String oVacio(String valor) {
        return valor == null ? "" : valor;
    }

    private static <T> List<T> lista(List<T> valores) {
        return valores == null ? List.of() : List.copyOf(valores);
    }

    /** Sin líneas en blanco: en el PDF serían viñetas vacías. */
    private static List<String> textos(List<String> valores) {
        return lista(valores).stream().filter(v -> !v.isBlank()).toList();
    }
}
