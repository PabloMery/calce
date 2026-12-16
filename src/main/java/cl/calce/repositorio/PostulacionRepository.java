package cl.calce.repositorio;

import cl.calce.modelo.Postulacion;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PostulacionRepository extends JpaRepository<Postulacion, Long> {

    /** Trae la oferta en la misma consulta, en vez de una consulta por postulación. */
    @Override
    @EntityGraph(attributePaths = "oferta")
    List<Postulacion> findAll();
}
