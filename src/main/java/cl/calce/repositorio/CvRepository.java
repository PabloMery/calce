package cl.calce.repositorio;

import cl.calce.modelo.Cv;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CvRepository extends JpaRepository<Cv, Long> {
    List<Cv> findByPerfilIdOrderById(Long perfilId);
}
