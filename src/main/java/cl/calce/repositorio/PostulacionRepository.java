package cl.calce.repositorio;

import cl.calce.api.Dtos.PostulacionSalida;
import cl.calce.modelo.Postulacion;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PostulacionRepository extends JpaRepository<Postulacion, Long> {

    /** Solo lo que muestra la lista: traer la entidad cargaría también cada PDF enviado. */
    @Query("""
            select new cl.calce.api.Dtos$PostulacionSalida(
                p.id, o.titulo, o.empresa, o.url, p.estado, p.enviadaEn, p.cv.id)
            from Postulacion p join p.oferta o
            order by p.id
            """)
    List<PostulacionSalida> listar();
}
