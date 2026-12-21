package cl.calce.servicio;

import cl.calce.modelo.ContenidoCv;
import cl.calce.modelo.ContenidoCv.Categoria;
import cl.calce.modelo.ContenidoCv.Entrada;
import cl.calce.modelo.ContenidoCv.Seccion;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Ordena el texto pegado de un CV en un borrador de {@link ContenidoCv}, con heurísticas y sin IA.
 * Nunca inventa: cada texto del resultado es una línea o un trozo de línea del original, y lo que no
 * se reconoce queda como párrafo. No registra el texto.
 */
public final class ImportadorCv {

    private static final Set<String> ENCABEZADOS = Set.of(
            "resumen", "perfil", "perfil profesional", "sobre mi", "acerca de", "extracto", "summary", "profile", "about",
            "experiencia", "experiencia laboral", "experiencia profesional", "experience", "work experience",
            "educacion", "formacion", "formacion academica", "estudios", "education",
            "habilidades", "competencias", "competencias tecnicas", "conocimientos", "tecnologias", "herramientas",
            "skills", "technical skills", "proyectos", "projects",
            "certificaciones", "certificados", "cursos", "licencias y certificaciones", "certifications", "courses",
            "idiomas", "languages", "logros", "reconocimientos", "premios", "awards", "voluntariado", "volunteer",
            "referencias", "references", "intereses");

    private static final Pattern VINETA = Pattern.compile("^[-•*·–▪○]\\s*");
    private static final Pattern CONTACTO = Pattern.compile("@|https?://|www\\.|linkedin|github", Pattern.CASE_INSENSITIVE);
    private static final Pattern PARTES_CONTACTO = Pattern.compile("\\s*[|·•]\\s*|\\s+-\\s+");
    private static final Pattern SEPARADOR = Pattern.compile("\\s+[|–—-]\\s+|\\s*\\|\\s*");
    private static final Pattern FECHA = Pattern.compile(
            "\\b(19|20)\\d{2}\\b|\\b(actual|actualidad|presente|present)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern ETIQUETA = Pattern.compile("^([^:]{1,40}):\\s+(.+)$");
    private static final Pattern HABILIDADES = Pattern.compile(
            "habilidad|competencia|conocimiento|tecnolog|herramienta|skill|idioma|language");
    private static final Pattern ENTRADAS = Pattern.compile(
            "experienc|educa|formacion|estudios|proyect|project|certific|curso|licencia|voluntar|volunteer");

    /** Una sección por llenar: las líneas vacías se conservan porque separan bloques. */
    private record Pendiente(String titulo, List<String> lineas) {
        Pendiente(String titulo) {
            this(titulo, new ArrayList<>());
        }
    }

    private static final class Borrador {
        final String titulo;
        String detalle;
        final List<String> logros = new ArrayList<>();

        Borrador(String titulo, String detalle) {
            this.titulo = titulo;
            this.detalle = detalle;
        }
    }

    public ContenidoCv importar(String texto) {
        String nombre = "";
        String titulo = "";
        List<String> contacto = new ArrayList<>();
        var previa = new Pendiente(""); // lo que sobra antes del primer encabezado
        var pendientes = new ArrayList<Pendiente>();
        Pendiente actual = previa;
        int vistas = 0;
        int libres = 0; // líneas previas al primer encabezado que no son contacto: la 1.ª es el nombre y la 2.ª el título

        for (String bruta : texto.split("\\R", -1)) {
            String linea = bruta.replaceAll("[\\s\\u00a0]+", " ").strip();
            if (linea.isEmpty()) {
                actual.lineas().add("");
                continue;
            }
            if (esEncabezado(linea, vistas >= 2)) {
                actual = new Pendiente(linea.replaceAll(":$", "").strip());
                pendientes.add(actual);
            } else if (actual == previa && esContacto(linea)) {
                for (String parte : PARTES_CONTACTO.split(linea)) {
                    if (!parte.isBlank()) contacto.add(parte);
                }
            } else if (actual == previa && libres++ == 0 && linea.length() <= 60) {
                nombre = linea;
            } else if (actual == previa && libres == 2 && linea.length() <= 80) {
                titulo = linea;
            } else if (actual == previa && !titulo.isEmpty() && esLugar(linea)) {
                contacto.add(linea);
            } else {
                actual.lineas().add(linea);
            }
            vistas++;
        }

        var secciones = new ArrayList<Seccion>();
        if (previa.lineas().stream().anyMatch(l -> !l.isEmpty())) secciones.add(otras(previa));
        for (Pendiente p : pendientes) secciones.add(construir(p));
        return new ContenidoCv(nombre, titulo, contacto, secciones);
    }

    private static Seccion construir(Pendiente p) {
        String clave = clave(p.titulo());
        if (HABILIDADES.matcher(clave).find()) return habilidades(p);
        if (ENTRADAS.matcher(clave).find()) return entradas(p);
        return otras(p);
    }

    /** "Etiqueta: a, b, c" es una categoría; el resto, párrafos. */
    private static Seccion habilidades(Pendiente p) {
        var parrafos = new ArrayList<String>();
        var categorias = new ArrayList<Categoria>();
        for (String linea : p.lineas()) {
            String texto = sinVineta(linea);
            if (texto.isEmpty()) continue;
            Matcher m = ETIQUETA.matcher(texto);
            if (m.matches()) categorias.add(new Categoria(m.group(1).strip(), m.group(2).strip()));
            else parrafos.add(texto);
        }
        return new Seccion(p.titulo(), parrafos, categorias, List.of());
    }

    /** La línea sin viñeta abre una entrada; con viñeta, es un logro de la entrada actual. */
    private static Seccion entradas(Pendiente p) {
        var lineas = p.lineas().stream().filter(l -> !l.isEmpty()).toList();
        var fechas = new ArrayList<Integer>();
        for (int i = 0; i < lineas.size(); i++) {
            String l = lineas.get(i);
            if (l.length() <= 60 && !l.contains("|") && FECHA.matcher(l).find()) fechas.add(i);
        }
        if (!fechas.isEmpty() && lineas.stream().noneMatch(l -> VINETA.matcher(l).find())) {
            return entradasPorFechas(p.titulo(), lineas, fechas);
        }
        var borradores = new ArrayList<Borrador>();
        Borrador actual = null;
        for (String linea : p.lineas()) {
            if (linea.isEmpty()) continue;
            Matcher vineta = VINETA.matcher(linea);
            if (vineta.find()) {
                String logro = linea.substring(vineta.end()).strip();
                if (logro.isEmpty()) continue;
                if (actual == null) {
                    actual = new Borrador("", "");
                    borradores.add(actual);
                }
                actual.logros.add(logro);
                continue;
            }
            Matcher separador = SEPARADOR.matcher(linea);
            boolean haySeparador = separador.find();
            if (haySeparador && FECHA.matcher(linea).find() && separador.end() < linea.length()
                    && !FECHA.matcher(linea.substring(0, separador.start())).find()) {
                actual = new Borrador(linea.substring(0, separador.start()), linea.substring(separador.end()));
                borradores.add(actual);
            } else if (actual != null && actual.detalle.isEmpty() && actual.logros.isEmpty()
                    && linea.length() <= 80 && (haySeparador || FECHA.matcher(linea).find())) {
                actual.detalle = linea;
            } else {
                actual = new Borrador(linea, "");
                borradores.add(actual);
            }
        }
        var entradas = borradores.stream().map(b -> new Entrada(b.titulo, b.detalle, b.logros)).toList();
        return new Seccion(p.titulo(), List.of(), List.of(), entradas);
    }

    /**
     * Estilo copia de LinkedIn, sin viñetas: cada línea de fecha suelta ancla una entrada. La línea
     * anterior es el cargo y la previa a esa, la organización (si no es parte de la entrada anterior);
     * una línea corta con coma después de la fecha es el lugar; lo que sigue son logros.
     */
    private static Seccion entradasPorFechas(String titulo, List<String> lineas, List<Integer> fechas) {
        int n = lineas.size();
        int m = fechas.size();
        int[] inicio = new int[m];
        int[] cierre = new int[m];
        String[] cargos = new String[m];
        String[] detalles = new String[m];
        int previo = -1; // última línea de la fecha o el lugar de la entrada anterior
        for (int k = 0; k < m; k++) {
            int i = fechas.get(k);
            boolean cargo = i - 1 > previo;
            boolean organizacion = i - 2 > previo;
            int siguiente = k + 1 < m ? fechas.get(k + 1) : n + 1;
            boolean lugar = i + 1 < siguiente - 1 && esLugar(lineas.get(i + 1));
            var partes = new ArrayList<String>();
            if (organizacion) partes.add(lineas.get(i - 2));
            partes.add(lineas.get(i));
            if (lugar) partes.add(lineas.get(i + 1));
            inicio[k] = organizacion ? i - 2 : cargo ? i - 1 : i;
            cierre[k] = lugar ? i + 1 : i;
            cargos[k] = cargo ? lineas.get(i - 1) : "";
            detalles[k] = String.join(" | ", partes);
            previo = cierre[k];
        }
        var entradas = new ArrayList<Entrada>();
        for (int k = 0; k < m; k++) {
            var logros = lineas.subList(cierre[k] + 1, k + 1 < m ? inicio[k + 1] : n);
            entradas.add(new Entrada(cargos[k], detalles[k], logros));
        }
        return new Seccion(titulo, lineas.subList(0, inicio[0]), List.of(), entradas);
    }

    /** Cada bloque (hasta una línea vacía) es un párrafo; una viñeta abre uno nuevo. */
    private static Seccion otras(Pendiente p) {
        var parrafos = new ArrayList<String>();
        var parrafo = new StringBuilder();
        for (String linea : p.lineas()) {
            Matcher vineta = VINETA.matcher(linea);
            if (linea.isEmpty() || vineta.find()) {
                cerrar(parrafo, parrafos);
                if (!linea.isEmpty()) linea = linea.substring(vineta.end()).strip();
            }
            if (linea.isEmpty()) continue;
            if (parrafo.length() > 0) parrafo.append(' ');
            parrafo.append(linea);
        }
        cerrar(parrafo, parrafos);
        return new Seccion(p.titulo(), parrafos, List.of(), List.of());
    }

    private static void cerrar(StringBuilder parrafo, List<String> parrafos) {
        if (parrafo.length() > 0) parrafos.add(parrafo.toString());
        parrafo.setLength(0);
    }

    /** El nombre común de una sección, o una línea corta toda en mayúsculas (salvo al inicio: ahí va el nombre). */
    private static boolean esEncabezado(String linea, boolean permiteMayusculas) {
        if (ENCABEZADOS.contains(clave(linea))) return true;
        return permiteMayusculas && linea.length() <= 40 && linea.equals(linea.toUpperCase(Locale.ROOT))
                && linea.chars().filter(Character::isLetter).count() >= 4
                && linea.chars().noneMatch(c -> Character.isDigit(c) || c == ',' || c == '|')
                && !VINETA.matcher(linea).find() && !esContacto(linea);
    }

    /** "Santiago, Chile": corta, con coma, sin números ni punto final. */
    private static boolean esLugar(String linea) {
        return linea.length() <= 40 && linea.contains(",") && !linea.endsWith(".")
                && linea.chars().noneMatch(Character::isDigit);
    }

    private static boolean esContacto(String linea) {
        return CONTACTO.matcher(linea).find() || linea.chars().filter(Character::isDigit).count() >= 8;
    }

    /** Sin acentos, mayúsculas ni ":" final, para comparar títulos. */
    private static String clave(String linea) {
        return Normalizer.normalize(linea, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT).replaceAll(":$", "").strip();
    }

    private static String sinVineta(String linea) {
        return VINETA.matcher(linea).replaceFirst("").strip();
    }
}
