package cl.calce.servicio;

import cl.calce.modelo.ContenidoCv;
import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** XHTML a PDF con texto seleccionable, para que lo lean los filtros ATS. */
public final class GeneradorPdf {

    // cada PDF usa mucha memoria: sin este tope, unas decenas a la vez dejan al servicio sin ella
    private static final Semaphore CUPOS = new Semaphore(2);
    private static final int ESPERA_SEGUNDOS = 10;

    private GeneradorPdf() { }

    public static byte[] generar(ContenidoCv contenido) {
        try {
            if (!CUPOS.tryAcquire(ESPERA_SEGUNDOS, TimeUnit.SECONDS)) throw ocupado();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw ocupado();
        }
        try {
            return crear(contenido);
        } finally {
            CUPOS.release();
        }
    }

    private static ResponseStatusException ocupado() {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Calce está creando muchos PDF. Inténtalo de nuevo en unos segundos");
    }

    private static byte[] crear(ContenidoCv contenido) {
        try (ByteArrayOutputStream salida = new ByteArrayOutputStream()) {
            PdfRendererBuilder pdf = new PdfRendererBuilder();
            pdf.withHtmlContent(PlantillaCv.html(contenido), null);
            pdf.toStream(salida);
            pdf.run();
            return salida.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo generar el PDF", e);
        }
    }
}
