package cl.calce.repositorio;

import cl.calce.modelo.Oferta;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OfertaRepository extends JpaRepository<Oferta, Long> {
    boolean existsByUrl(String url);
    boolean existsByUrlAndIdNot(String url, Long id);
}
