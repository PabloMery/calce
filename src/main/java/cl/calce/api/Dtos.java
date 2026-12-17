package cl.calce.api;

import cl.calce.comparacion.Comparador.Sugerencia;
import cl.calce.modelo.BaseCv;
import cl.calce.modelo.ContenidoCv;
import cl.calce.modelo.Estado;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Set;

/** Lo que entra y sale de la API. Las entidades no se exponen directamente. */
public final class Dtos {

    private Dtos() { }

    public record PerfilEntrada(@NotBlank @Size(max = 120) String nombre,
                                @NotNull Set<@NotNull String> habilidades) { }

    public record PerfilSalida(String nombre, Set<String> habilidades) { }

    public record TextoOferta(@NotBlank String texto, String titulo) { }

    public record Comparacion(Set<String> requisitos, Set<String> cumples,
                              Set<String> teFalta, Sugerencia sugerencia) { }

    public record CvEntrada(@NotNull BaseCv base, Boolean adaptado, @Size(max = 80) String nombre,
                            @NotNull ContenidoCv contenido) {
        public CvEntrada {
            adaptado = adaptado != null && adaptado; // opcional: sin él, es un CV base
        }
    }

    public record CvCambios(@Size(max = 80) String nombre, @NotNull ContenidoCv contenido) { }

    public record VistaPrevia(String html, Set<String> menciona, Set<String> fueraDelPerfil) { }

    public record CvSalida(Long id, BaseCv base, boolean adaptado, String nombre, Set<String> cubre,
                           boolean desactualizado) { }

    public record CvDetalle(Long id, BaseCv base, boolean adaptado, String nombre, ContenidoCv contenido,
                            boolean desactualizado) { }

    /** Lo que hace falta de un CV para sugerirlo: su contenido no viaja. */
    public record CvResumen(@NotNull Long id, @NotNull BaseCv base, @NotNull Set<@NotNull String> cubre) { }

    public record Habilidades(@NotNull Set<@NotNull String> habilidades) { }

    public record ParaComparar(@NotBlank String texto, String titulo, @NotNull Set<@NotNull String> habilidades,
                               @NotNull List<@NotNull @Valid CvResumen> cvs) { }

    public record ParaVistaPrevia(@NotNull ContenidoCv contenido, @NotNull Set<@NotNull String> habilidades) { }

    public record ParaPdf(@NotNull BaseCv base, @Size(max = 80) String nombre, @NotNull ContenidoCv contenido) { }

    public record CvBorrados(int borrados) { }

    public record OfertaEntrada(@NotBlank @Size(max = 200) String titulo,
                                @Size(max = 200) String empresa,
                                String url,
                                @NotBlank String texto) { }

    public record PostulacionCambios(@NotBlank @Size(max = 200) String titulo,
                                     @Size(max = 200) String empresa,
                                     String url) { }

    public record PostulacionSalida(Long id, String titulo, String empresa, String url,
                                    Estado estado, Instant enviadaEn, Long cvId) { }

    /** credencial: el "id_token" que Google entrega a la extensión. */
    public record Credencial(@NotBlank @Size(max = 4096) String credencial) { }

    public record Canje(@NotBlank @Size(max = 4096) String credencial, @NotBlank @Size(max = 60) String codigo) { }

    public record CuentaSalida(String correo, boolean completo) { }

    public record Archivo(String nombre, byte[] datos) { }

    public record CambioEstado(@NotNull Estado estado) { }
}
