package cl.calce.api;

import cl.calce.api.Dtos.*;
import cl.calce.servicio.CuentaService;
import cl.calce.servicio.IdentidadGoogle;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** No hay ruta para crear códigos: se hace con un comando. */
@RestController
@RequestMapping("/api/cuenta")
public class CuentaController {

    private final CuentaService servicio;
    private final IdentidadGoogle google;

    public CuentaController(CuentaService servicio, IdentidadGoogle google) {
        this.servicio = servicio;
        this.google = google;
    }

    @PostMapping
    public CuentaSalida ver(@Valid @RequestBody Credencial c) {
        return servicio.ver(google.verificar(c.credencial()));
    }

    @PostMapping("/canje")
    public CuentaSalida canjear(@Valid @RequestBody Canje c) {
        return servicio.canjear(google.verificar(c.credencial()), c.codigo());
    }

    @PostMapping("/borrar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@Valid @RequestBody Credencial c) {
        servicio.borrar(google.verificar(c.credencial()));
    }
}
