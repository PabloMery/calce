package cl.calce.repositorio;

import static org.junit.jupiter.api.Assertions.assertEquals;

import cl.calce.modelo.*;
import cl.calce.modelo.ContenidoCv.*;
import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** Prueba de integración contra un PostgreSQL real. Necesita Docker. */
@SpringBootTest
@Testcontainers
@Transactional
class PersistenciaTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16-alpine");

    @Autowired PerfilRepository perfiles;
    @Autowired OfertaRepository ofertas;
    @Autowired CvRepository cvs;
    @Autowired PostulacionRepository postulaciones;
    @Autowired EntityManager em;

    @Test
    void guardaYRecuperaUnaPostulacionEnviada() {
        Perfil perfil = perfiles.save(new Perfil("Prueba", Set.of("java")));
        ContenidoCv contenido = new ContenidoCv("Ana", "Dev", List.of("Santiago"), List.of(
                new Seccion("PROYECTOS", List.of("Hola"), List.of(new Categoria("Datos", "SQL")),
                        List.of(new Entrada("App", "2026", List.of("Java"))))));
        Cv cv = cvs.save(new Cv(perfil, BaseCv.FULLSTACK, false, contenido, Set.of("java")));
        Oferta oferta = ofertas.save(new Oferta("Dev Jr", "Empresa", null, "Java", Set.of("java")));
        Postulacion postulacion = new Postulacion(oferta);
        postulacion.marcarEnviada(cv, new byte[] {1, 2, 3}, Instant.now());
        Long id = postulaciones.save(postulacion).getId();

        em.flush();
        em.clear(); // obliga a leer desde la base

        Postulacion leida = postulaciones.findById(id).orElseThrow();
        assertEquals(Estado.ENVIADA, leida.getEstado());
        assertEquals(contenido, leida.getCv().getContenido());
        assertEquals(Set.of("java"), leida.getCv().getCubre());
    }
}
