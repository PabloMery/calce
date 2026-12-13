package cl.calce.servicio;

import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Map;

/** XHTML a PDF con texto seleccionable, para que lo lean los filtros ATS. */
public final class GeneradorPdf {

    private GeneradorPdf() { }

    public static byte[] generar(Map<String, Object> contenido) {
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
