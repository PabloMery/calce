package cl.calce.servicio;

import cl.calce.api.Dtos.*;
import cl.calce.comparacion.Cargo;
import cl.calce.comparacion.Comparador;
import cl.calce.comparacion.ExtractorRequisitos;
import cl.calce.modelo.*;
import cl.calce.repositorio.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class CalceService {

    private final ExtractorRequisitos extractor = new ExtractorRequisitos();
    private final Comparador comparador = new Comparador();

    private final PerfilRepository perfiles;
    private final OfertaRepository ofertas;
    private final CvRepository cvs;
    private final PostulacionRepository postulaciones;

    public CalceService(PerfilRepository perfiles, OfertaRepository ofertas,
                        CvRepository cvs, PostulacionRepository postulaciones) {
        this.perfiles = perfiles;
        this.ofertas = ofertas;
        this.cvs = cvs;
        this.postulaciones = postulaciones;
    }

    /** Por ahora hay un solo perfil: el tuyo. */
    public PerfilSalida guardarPerfil(PerfilEntrada entrada) {
        Set<String> habilidades = extractor.normalizar(entrada.habilidades());
        Perfil perfil = perfiles.findFirstByOrderByIdAsc().orElse(null);
        if (perfil == null) {
            perfil = perfiles.save(new Perfil(entrada.nombre(), habilidades));
        } else {
            perfil.cambiarNombre(entrada.nombre());
            perfil.actualizarHabilidades(habilidades);
            // Una habilidad nueva puede estar ya en un CV. Solo se suma: si se quitara lo que falta
            // en el perfil, el CV que todavía lo menciona parecería vigente
            for (Cv cv : cvs.findByPerfilIdOrderById(perfil.getId())) {
                Set<String> cubre = mencionadas(cv.getContenido(), habilidades);
                cubre.retainAll(habilidades); // ampliar el catálogo no desactualiza un CV; al editarlo, se avisa
                cubre.addAll(cv.getCubre());
                cv.editar(cv.getContenido(), cubre);
            }
        }
        return salida(perfil);
    }

    @Transactional(readOnly = true)
    public PerfilSalida verPerfil() {
        return salida(perfilActual());
    }

    @Transactional(readOnly = true)
    public Comparacion comparar(String titulo, String texto) {
        Perfil perfil = perfilActual();
        Set<String> requisitos = extractor.extraer(texto, perfil.getHabilidades());
        Cargo cargo = Cargo.de(titulo, texto);
        var guardados = vigentes(perfil).stream()
                .map(cv -> new Comparador.CvGuardado(cv.getId(), cv.getCubre(), cargo.afinidad(cv.getBase())))
                .toList();
        var r = comparador.comparar(requisitos, perfil.getHabilidades(), guardados);
        return new Comparacion(requisitos, r.cumples(), r.teFalta(), r.sugerencia().orElse(null));
    }

    public CvDetalle guardarCv(CvEntrada entrada) {
        Perfil perfil = perfilActual();
        Set<String> cubre = revisar(entrada.contenido(), perfil, Set.of());
        // Volver a cargar el mismo CV no crea una copia, pero sí pone al día lo que cubre
        Cv ultimo = entrada.adaptado() ? null : ultimosPorBase(perfil).get(entrada.base());
        if (ultimo != null && ultimo.getContenido().equals(entrada.contenido())) {
            ultimo.editar(entrada.contenido(), cubre);
            return detalle(ultimo, perfil);
        }
        Cv cv = new Cv(perfil, entrada.base(), entrada.adaptado(), entrada.contenido(), cubre);
        cv.renombrar(limpiar(entrada.nombre()));
        return detalle(cvs.save(cv), perfil);
    }

    @Transactional(readOnly = true)
    public CvDetalle verCv(Long id) {
        return detalle(buscarCv(id), perfilActual());
    }

    /** Cambia el mismo CV: lo que ya se envió quedó guardado como PDF en su postulación. */
    public CvDetalle editarCv(Long id, String nombre, ContenidoCv contenido) {
        Perfil perfil = perfilActual();
        Cv cv = buscarCv(id);
        cv.editar(contenido, revisar(contenido, perfil, cv.getCubre()));
        cv.renombrar(limpiar(nombre));
        return detalle(cv, perfil);
    }

    /** Cómo se vería un CV y qué habilidades menciona, sin guardarlo. */
    @Transactional(readOnly = true)
    public VistaPrevia vistaPrevia(ContenidoCv contenido) {
        return new VistaPrevia(PlantillaCv.html(contenido), mencionadas(contenido, misHabilidades()));
    }

    private Set<String> mencionadas(ContenidoCv contenido, Set<String> propias) {
        return extractor.extraer(PlantillaCv.textoPlano(contenido), propias);
    }

    /**
     * Lo que el texto menciona: es lo que termina en el PDF, y todo debe estar en el perfil.
     * "declaradas" es lo que el CV ya decía: permite notar algo fuera del catálogo que quitaste del perfil.
     */
    private Set<String> revisar(ContenidoCv contenido, Perfil perfil, Set<String> declaradas) {
        PlantillaCv.html(contenido); // falla ahora, no al descargar
        Set<String> propias = new TreeSet<>(perfil.getHabilidades());
        propias.addAll(declaradas);
        Set<String> cubre = mencionadas(contenido, propias);
        Set<String> fueraDelPerfil = new TreeSet<>(cubre);
        fueraDelPerfil.removeAll(perfil.getHabilidades());
        if (!fueraDelPerfil.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El CV menciona habilidades que no están en tu perfil: " + String.join(", ", fueraDelPerfil));
        }
        return cubre;
    }

    @Transactional(readOnly = true)
    public List<CvSalida> listarCvs() {
        Perfil perfil = perfilActual();
        List<Cv> vigentes = vigentes(perfil);
        return cvs.findByPerfilIdOrderById(perfil.getId()).stream()
                .map(cv -> salida(cv, vigentes.contains(cv)))
                .toList();
    }

    /** Los que se enviaron a una empresa se conservan: son parte del historial. */
    public CvBorrados borrarCvDesactualizados() {
        Perfil perfil = perfilActual();
        List<Cv> sobrantes = new ArrayList<>(cvs.sinUso(perfil.getId()));
        sobrantes.removeAll(vigentes(perfil));
        cvs.deleteAll(sobrantes);
        return new CvBorrados(sobrantes.size());
    }

    public PostulacionSalida guardarPostulacion(OfertaEntrada e) {
        String url = limpiar(e.url());
        if (url != null && ofertas.existsByUrl(url)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya guardaste esta oferta");
        }
        Oferta oferta = ofertas.save(new Oferta(e.titulo(), e.empresa(), url, e.texto(),
                extractor.extraer(e.texto(), misHabilidades())));
        return salida(postulaciones.save(new Postulacion(oferta)));
    }

    public PostulacionSalida editarPostulacion(Long id, PostulacionCambios c) {
        Postulacion postulacion = buscar(id);
        Oferta oferta = postulacion.getOferta();
        String url = limpiar(c.url());
        if (url != null && ofertas.existsByUrlAndIdNot(url, oferta.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Otra postulación ya tiene ese enlace");
        }
        oferta.corregir(c.titulo(), c.empresa(), url);
        return salida(postulacion);
    }

    @Transactional(readOnly = true)
    public List<PostulacionSalida> listarPostulaciones() {
        return postulaciones.listar();
    }

    @Transactional(readOnly = true)
    public Archivo pdfDeCv(Long cvId) {
        Cv cv = buscarCv(cvId);
        return new Archivo(PlantillaCv.nombreArchivo(cv.getContenido(), cv.getBase(), cv.getNombre()),
                GeneradorPdf.generar(cv.getContenido()));
    }

    /** El PDF exacto que quedó registrado al enviar. */
    @Transactional(readOnly = true)
    public Archivo pdfEnviado(Long id) {
        Postulacion p = buscar(id);
        if (p.getPdfEnviado() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Todavía no se ha enviado");
        }
        Cv cv = p.getCv();
        return new Archivo(PlantillaCv.nombreArchivo(cv.getContenido(), cv.getBase(), cv.getNombre()),
                p.getPdfEnviado());
    }

    /** Si no se sube un PDF, se guarda el generado a partir del CV. */
    public PostulacionSalida registrarEnvio(Long id, Long cvId, byte[] pdf) {
        Postulacion postulacion = buscar(id);
        Cv cv = buscarCv(cvId);
        postulacion.marcarEnviada(cv, pdf != null ? pdf : GeneradorPdf.generar(cv.getContenido()),
                Instant.now());
        return salida(postulacion);
    }

    public PostulacionSalida cambiarEstado(Long id, Estado estado) {
        Postulacion postulacion = buscar(id);
        postulacion.cambiarEstado(estado);
        return salida(postulacion);
    }

    private static String limpiar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.strip();
    }

    /** Vacío si todavía no hay perfil: guardar una oferta no lo exige. */
    private Set<String> misHabilidades() {
        return perfiles.findFirstByOrderByIdAsc().map(Perfil::getHabilidades).orElse(Set.of());
    }

    private Perfil perfilActual() {
        return perfiles.findFirstByOrderByIdAsc().orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Primero guarda tu perfil"));
    }

    /**
     * Un CV está vigente si todo lo que declara sigue en el perfil y, si es base, es el último de
     * su tipo. Agregar habilidades no lo afecta: sigue siendo cierto.
     */
    private List<Cv> vigentes(Perfil perfil) {
        Map<BaseCv, Cv> ultimos = ultimosPorBase(perfil);
        return cvs.findByPerfilIdOrderById(perfil.getId()).stream()
                .filter(cv -> cv.isAdaptado() || cv == ultimos.get(cv.getBase()))
                .filter(cv -> perfil.getHabilidades().containsAll(cv.getCubre()))
                .toList();
    }

    private Map<BaseCv, Cv> ultimosPorBase(Perfil perfil) {
        Map<BaseCv, Cv> ultimos = new EnumMap<>(BaseCv.class);
        cvs.findByPerfilIdOrderById(perfil.getId()).stream()
                .filter(cv -> !cv.isAdaptado())
                .forEach(cv -> ultimos.put(cv.getBase(), cv));
        return ultimos;
    }

    private Cv buscarCv(Long id) {
        return cvs.findById(id).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe ese CV"));
    }

    private Postulacion buscar(Long id) {
        return postulaciones.findById(id).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe esa postulación"));
    }

    private PerfilSalida salida(Perfil p) {
        return new PerfilSalida(p.getNombre(), p.getHabilidades());
    }

    private CvSalida salida(Cv cv, boolean vigente) {
        return new CvSalida(cv.getId(), cv.getBase(), cv.isAdaptado(), cv.getNombre(), cv.getCubre(), !vigente);
    }

    private CvDetalle detalle(Cv cv, Perfil perfil) {
        return new CvDetalle(cv.getId(), cv.getBase(), cv.isAdaptado(), cv.getNombre(), cv.getContenido(),
                !vigentes(perfil).contains(cv));
    }

    private PostulacionSalida salida(Postulacion p) {
        Oferta o = p.getOferta();
        return new PostulacionSalida(p.getId(), o.getTitulo(), o.getEmpresa(), o.getUrl(),
                p.getEstado(), p.getEnviadaEn(),
                p.getCv() == null ? null : p.getCv().getId());
    }
}
