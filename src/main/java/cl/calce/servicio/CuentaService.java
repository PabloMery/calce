package cl.calce.servicio;

import cl.calce.api.Dtos.CuentaSalida;
import cl.calce.servicio.IdentidadGoogle.Persona;
import java.util.List;
import java.util.stream.Stream;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Quién tiene el plan completo. Una cuenta existe solo desde que canjea un código. */
@Service
@Transactional
public class CuentaService {

    private final JdbcClient base;
    private final IdentidadGoogle google;

    public CuentaService(JdbcClient base, IdentidadGoogle google) {
        this.base = base;
        this.google = google;
    }

    /** Para recuperar el plan en otro navegador. No guarda nada. */
    @Transactional(readOnly = true)
    public CuentaSalida ver(String credencial) {
        Persona persona = google.verificar(credencial);
        return new CuentaSalida(persona.correo(), tienePlan(persona));
    }

    public CuentaSalida canjear(String credencial, String codigo) {
        Persona persona = google.verificar(credencial);
        // Al actualizar la fila, dos canjes de la misma cuenta pasan de a uno
        long cuenta = base.sql("""
                insert into cuenta (google_id, correo) values (:googleId, :correo)
                on conflict (google_id) do update set correo = excluded.correo
                returning id""")
                .param("googleId", persona.googleId()).param("correo", persona.correo())
                .query(Long.class).single();
        if (!tienePlan(persona)) { // si ya lo tiene, el código queda libre para otra persona
            int canjeados = base.sql("""
                    update codigo set canjeado_por = :cuenta, canjeado_en = now()
                    where huella = :huella and canjeado_por is null""")
                    .param("cuenta", cuenta).param("huella", Codigo.huella(codigo)).update();
            if (canjeados == 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Ese código no existe o ya se usó");
            }
        }
        return new CuentaSalida(persona.correo(), true);
    }

    /** Se muestran una sola vez: en la base queda solo su huella. */
    public List<String> crearCodigos(int cantidad) {
        if (cantidad < 1 || cantidad > 100) {
            throw new IllegalArgumentException("Se pueden crear entre 1 y 100 códigos");
        }
        List<String> codigos = Stream.generate(Codigo::nuevo).limit(cantidad).toList();
        codigos.forEach(c -> base.sql("insert into codigo (huella) values (:huella)")
                .param("huella", Codigo.huella(c)).update());
        return codigos;
    }

    private boolean tienePlan(Persona persona) {
        return base.sql("""
                select exists (select 1 from codigo join cuenta on cuenta.id = codigo.canjeado_por
                               where cuenta.google_id = :googleId)""")
                .param("googleId", persona.googleId()).query(Boolean.class).single();
    }
}
