package cl.calce.repositorio;

import cl.calce.modelo.Cv;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface CvRepository extends JpaRepository<Cv, Long> {
    List<Cv> findByPerfilIdOrderById(Long perfilId);

    /** Hechos con otra versión del perfil y que ninguna postulación usa. */
    @Query("""
            select c from Cv c
            where c.perfil.id = :perfilId and c.versionPerfil <> :versionActual
              and not exists (select p.id from Postulacion p where p.cv = c)
            """)
    List<Cv> desactualizadosSinUso(Long perfilId, int versionActual);
}
