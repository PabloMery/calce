package cl.calce.api;

import cl.calce.modelo.BaseCv;
import cl.calce.modelo.Estado;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Map;
import java.util.Set;

/** Lo que entra y sale de la API. Las entidades no se exponen directamente. */
public final class Dtos {

    private Dtos() { }

    public record PerfilEntrada(@NotBlank @Size(max = 120) String nombre,
                                @NotNull Set<@NotNull String> habilidades) { }

    public record PerfilSalida(String nombre, Set<String> habilidades, int version) { }

    public record TextoOferta(@NotBlank String texto) { }

    public record Comparacion(Set<String> requisitos, Set<String> cumples,
                              Set<String> teFalta, Long cvReutilizable) { }

    public record CvEntrada(@NotNull BaseCv base, @NotNull Map<String, Object> contenido,
                            Set<@NotNull String> cubre) { } // sin "cubre", se deduce del texto

    public record CvSalida(Long id, BaseCv base, Set<String> cubre, boolean desactualizado) { }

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

    public record Archivo(String nombre, byte[] datos) { }

    public record CambioEstado(@NotNull Estado estado) { }
}
