package cl.calce.repositorio;

import cl.calce.modelo.Postulacion;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PostulacionRepository extends JpaRepository<Postulacion, Long> { }
