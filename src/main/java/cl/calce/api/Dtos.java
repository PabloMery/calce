package cl.calce.api;

import cl.calce.comparacion.Comparador.Sugerencia;
import cl.calce.modelo.BaseCv;
import cl.calce.modelo.ContenidoCv;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Set;

/** Lo que entra y sale de la API. Las entidades no se exponen directamente. */
public final class Dtos {

    private Dtos() { }

    public record Comparacion(Set<String> requisitos, Set<String> cumples,
                              Set<String> teFalta, Sugerencia sugerencia) { }

    public record VistaPrevia(String html, Set<String> menciona, Set<String> fueraDelPerfil) { }

    /** Lo que hace falta de un CV para sugerirlo: su contenido no viaja. */
    public record CvResumen(@NotNull Long id, @NotNull BaseCv base,
                            @NotNull @Size(max = CVS) Set<@NotNull String> cubre) { }

    // cada habilidad se busca en todo el texto: sin estos topes, una sola petición ocupa el motor por minutos
    private static final int HABILIDADES = 300;
    private static final int LARGO_HABILIDAD = 100;
    private static final int LARGO_TEXTO = 50000;
    private static final int CVS = 1000;

    public record Habilidades(
            @NotNull @Size(max = HABILIDADES) Set<@NotNull @Size(max = LARGO_HABILIDAD) String> habilidades) { }

    public record ParaComparar(@NotBlank @Size(max = LARGO_TEXTO) String texto, @Size(max = 500) String titulo,
                               @NotNull @Size(max = HABILIDADES) Set<@NotNull @Size(max = LARGO_HABILIDAD) String> habilidades,
                               @NotNull @Size(max = CVS) List<@NotNull @Valid CvResumen> cvs) { }

    public record ParaVistaPrevia(@NotNull ContenidoCv contenido,
                                  @NotNull @Size(max = HABILIDADES) Set<@NotNull @Size(max = LARGO_HABILIDAD) String> habilidades) { }

    public record ParaImportar(@NotBlank @Size(max = LARGO_TEXTO) String texto) { }

    public record ParaPdf(@NotNull BaseCv base, @Size(max = 80) String nombre, @NotNull ContenidoCv contenido) { }

    /** credencial: el "id_token" que Google entrega a la extensión. */
    public record Credencial(@NotBlank @Size(max = 4096) String credencial) { }

    public record Canje(@NotBlank @Size(max = 4096) String credencial, @NotBlank @Size(max = 60) String codigo) { }

    public record CuentaSalida(String correo, boolean completo) { }

    public record Archivo(String nombre, byte[] datos) { }
}
