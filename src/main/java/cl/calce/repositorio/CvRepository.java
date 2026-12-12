package cl.calce.repositorio;

import cl.calce.modelo.Cv;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CvRepository extends JpaRepository<Cv, Long> { }
