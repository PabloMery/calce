package cl.calce.api;

import cl.calce.api.Dtos.*;
import cl.calce.modelo.ContenidoCv;
import cl.calce.servicio.GeneradorPdf;
import cl.calce.servicio.Motor;
import cl.calce.servicio.PlantillaCv;
import jakarta.validation.Valid;
import java.util.Set;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Las rutas que irán a la nube: los datos vienen en cada petición y no se guardan. */
@RestController
@RequestMapping("/api/motor")
public class MotorController {

    private final Motor motor;

    public MotorController(Motor motor) {
        this.motor = motor;
    }

    /** Los nombres con que Calce conoce las habilidades: "SpringBoot" es "spring boot". */
    @PostMapping("/habilidades")
    public Set<String> normalizar(@Valid @RequestBody Habilidades entrada) {
        return motor.normalizar(entrada.habilidades());
    }

    @PostMapping("/comparaciones")
    public Comparacion comparar(@Valid @RequestBody ParaComparar e) {
        return motor.comparar(e.titulo(), e.texto(), motor.normalizar(e.habilidades()), e.cvs());
    }

    @PostMapping("/vista-previa")
    public VistaPrevia vistaPrevia(@Valid @RequestBody ParaVistaPrevia e) {
        return motor.vistaPrevia(e.contenido(), motor.normalizar(e.habilidades()));
    }

    @PostMapping("/importar")
    public ContenidoCv importar(@Valid @RequestBody ParaImportar e) {
        return motor.importar(e.texto());
    }

    @PostMapping("/pdf")
    public ResponseEntity<byte[]> pdf(@Valid @RequestBody ParaPdf e) {
        return descarga(new Archivo(
                PlantillaCv.nombreArchivo(e.contenido(), e.base(), e.nombre()), GeneradorPdf.generar(e.contenido())));
    }

    private static ResponseEntity<byte[]> descarga(Archivo archivo) {
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(archivo.nombre()).build().toString())
                .body(archivo.datos());
    }
}
