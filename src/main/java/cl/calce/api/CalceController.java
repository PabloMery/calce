package cl.calce.api;

import cl.calce.api.Dtos.*;
import cl.calce.servicio.CalceService;
import cl.calce.servicio.PlantillaCv;
import jakarta.validation.Valid;
import java.io.IOException;
import java.util.List;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class CalceController {

    private final CalceService servicio;

    public CalceController(CalceService servicio) {
        this.servicio = servicio;
    }

    @PutMapping("/perfil")
    public PerfilSalida guardarPerfil(@Valid @RequestBody PerfilEntrada entrada) {
        return servicio.guardarPerfil(entrada);
    }

    @GetMapping("/perfil")
    public PerfilSalida verPerfil() {
        return servicio.verPerfil();
    }

    /** Compara sin guardar nada. */
    @PostMapping("/comparaciones")
    public Comparacion comparar(@Valid @RequestBody TextoOferta oferta) {
        return servicio.comparar(oferta.texto());
    }

    @PostMapping("/cvs")
    @ResponseStatus(HttpStatus.CREATED)
    public CvDetalle guardarCv(@Valid @RequestBody CvEntrada entrada) {
        return servicio.guardarCv(entrada);
    }

    /** Cómo se vería el CV, sin guardarlo. */
    @PostMapping("/cvs/vista-previa")
    public VistaPrevia vistaPrevia(@Valid @RequestBody CvCambios cambios) {
        return new VistaPrevia(PlantillaCv.html(cambios.contenido()));
    }

    @GetMapping("/cvs/{id}")
    public CvDetalle verCv(@PathVariable Long id) {
        return servicio.verCv(id);
    }

    @PutMapping("/cvs/{id}")
    public CvDetalle editarCv(@PathVariable Long id, @Valid @RequestBody CvCambios cambios) {
        return servicio.editarCv(id, cambios.contenido());
    }

    @GetMapping("/cvs")
    public List<CvSalida> listarCvs() {
        return servicio.listarCvs();
    }

    /** Solo los que ninguna postulación usa. */
    @DeleteMapping("/cvs/desactualizados")
    public CvBorrados borrarCvDesactualizados() {
        return servicio.borrarCvDesactualizados();
    }

    @PostMapping("/postulaciones")
    @ResponseStatus(HttpStatus.CREATED)
    public PostulacionSalida guardarPostulacion(@Valid @RequestBody OfertaEntrada oferta) {
        return servicio.guardarPostulacion(oferta);
    }

    @GetMapping("/postulaciones")
    public List<PostulacionSalida> listarPostulaciones() {
        return servicio.listarPostulaciones();
    }

    @PostMapping(value = "/postulaciones/{id}/envio", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PostulacionSalida registrarEnvio(@PathVariable Long id,
                                            @RequestParam Long cvId,
                                            @RequestParam(required = false) MultipartFile pdf) throws IOException {
        if (pdf != null && pdf.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El PDF está vacío");
        }
        return servicio.registrarEnvio(id, cvId, pdf == null ? null : pdf.getBytes());
    }

    @GetMapping("/cvs/{id}/pdf")
    public ResponseEntity<byte[]> pdfDeCv(@PathVariable Long id) {
        return descarga(servicio.pdfDeCv(id));
    }

    @GetMapping("/postulaciones/{id}/pdf")
    public ResponseEntity<byte[]> pdfEnviado(@PathVariable Long id) {
        return descarga(servicio.pdfEnviado(id));
    }

    private ResponseEntity<byte[]> descarga(Archivo archivo) {
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(archivo.nombre()).build().toString())
                .body(archivo.datos());
    }

    @PutMapping("/postulaciones/{id}")
    public PostulacionSalida editarPostulacion(@PathVariable Long id,
                                               @Valid @RequestBody PostulacionCambios cambios) {
        return servicio.editarPostulacion(id, cambios);
    }

    @PatchMapping("/postulaciones/{id}/estado")
    public PostulacionSalida cambiarEstado(@PathVariable Long id,
                                           @Valid @RequestBody CambioEstado cambio) {
        return servicio.cambiarEstado(id, cambio.estado());
    }
}
