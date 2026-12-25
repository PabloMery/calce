package cl.calce.servicio;

import cl.calce.api.Dtos.Comparacion;
import cl.calce.api.Dtos.CvResumen;
import cl.calce.api.Dtos.VistaPrevia;
import cl.calce.comparacion.Cargo;
import cl.calce.comparacion.Comparador;
import cl.calce.comparacion.ExtractorRequisitos;
import cl.calce.modelo.ContenidoCv;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import org.springframework.stereotype.Component;

/** Los cálculos de Calce. No lee, guarda ni registra nada: todo lo que usa llega en la petición. */
@Component
public class Motor {

    private final ExtractorRequisitos extractor = new ExtractorRequisitos();
    private final Comparador comparador = new Comparador();
    private final ImportadorCv importador = new ImportadorCv();

    public Set<String> normalizar(Set<String> habilidades) {
        return extractor.normalizar(habilidades);
    }

    public Set<String> requisitos(String texto, Set<String> habilidades) {
        return extractor.extraer(texto, habilidades);
    }

    /** Solo se sugiere entre los CV recibidos: deben ser los vigentes. */
    public Comparacion comparar(String titulo, String texto, Set<String> habilidades, List<CvResumen> vigentes) {
        Set<String> requisitos = requisitos(texto, habilidades);
        Cargo cargo = Cargo.de(titulo, texto);
        var guardados = vigentes.stream()
                .map(cv -> new Comparador.CvGuardado(cv.id(), cv.cubre(), cargo.afinidad(cv.base())))
                .toList();
        var r = comparador.comparar(requisitos, habilidades, guardados);
        return new Comparacion(requisitos, r.cumples(), r.teFalta(), r.sugerencia().orElse(null));
    }

    /** Cómo se vería un CV y qué habilidades menciona. */
    public VistaPrevia vistaPrevia(ContenidoCv contenido, Set<String> habilidades) {
        String html = PlantillaCv.html(contenido); // primero: rechaza un CV demasiado largo antes de buscar en él
        Set<String> menciona = mencionadas(contenido, habilidades);
        Set<String> fueraDelPerfil = new TreeSet<>(menciona);
        fueraDelPerfil.removeAll(habilidades);
        return new VistaPrevia(html, menciona, fueraDelPerfil);
    }

    /** Un borrador de CV con el texto pegado; la persona lo revisa antes de guardarlo. */
    public ContenidoCv importar(String texto) {
        return importador.importar(texto);
    }

    private Set<String> mencionadas(ContenidoCv contenido, Set<String> habilidades) {
        return extractor.extraer(PlantillaCv.textoPlano(contenido), habilidades);
    }
}
