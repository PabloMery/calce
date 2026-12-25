package cl.calce.api;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.nullValue;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import cl.calce.servicio.Motor;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/** Sin Spring Boot ni PostgreSQL: si estas rutas necesitaran la base de datos, fallarían aquí. */
class MotorControllerTest {

    private static final String CV = "{\"nombre\": \"Ana Pérez\", \"titulo\": \"Java y Docker\"}";

    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(new MotorController(new Motor()))
            .setControllerAdvice(new ManejadorErrores()).build();

    @Test
    void normalizaLasHabilidades() throws Exception {
        pedir("habilidades", "{\"habilidades\": [\"SpringBoot\", \"Figma\"]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[1]").value("spring boot"));
    }

    @Test
    void comparaYSugiereSoloConLoQueRecibe() throws Exception {
        String datos = "{\"titulo\": \"Analista QA\", \"texto\": \"Java, SQL y Docker\", "
                + "\"habilidades\": [\"Java\", \"SQL\"], \"cvs\": [%s]}";

        pedir("comparaciones", datos.formatted("{\"id\": 1, \"base\": \"QA\", \"cubre\": [\"java\"]}, "
                + "{\"id\": 2, \"base\": \"GENERAL\", \"cubre\": [\"java\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cumples.length()").value(2))
                .andExpect(jsonPath("$.teFalta[0]").value("docker"))
                .andExpect(jsonPath("$.sugerencia.cvId").value(1)) // empatan: decide el cargo
                .andExpect(jsonPath("$.sugerencia.faltan[0]").value("sql"));
        pedir("comparaciones", datos.formatted("")).andExpect(jsonPath("$.sugerencia").value(nullValue()));
    }

    @Test
    void muestraLaVistaPreviaYLoQueNoEstaEnElPerfil() throws Exception {
        pedir("vista-previa", "{\"contenido\": " + CV + ", \"habilidades\": [\"Java\"]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.html").value(containsString("<h1>Ana Pérez</h1>")))
                .andExpect(jsonPath("$.menciona.length()").value(2))
                .andExpect(jsonPath("$.fueraDelPerfil[0]").value("docker"));
    }

    @Test
    void generaElPdfConSuNombre() throws Exception {
        pedir("pdf", "{\"base\": \"QA\", \"nombre\": \"Dev Web\", \"contenido\": " + CV + "}")
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string("Content-Disposition", containsString("CV_Ana_Perez_Dev_Web.pdf")))
                .andExpect(content().string(startsWith("%PDF")));
    }

    @Test
    void importaElTextoDeUnCvComoBorrador() throws Exception {
        pedir("importar", "{\"texto\": \"Ana Pérez\\nQA\\n\\nHabilidades:\\nLenguajes: Java, SQL\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Ana Pérez"))
                .andExpect(jsonPath("$.titulo").value("QA"))
                .andExpect(jsonPath("$.secciones[0].titulo").value("Habilidades"))
                .andExpect(jsonPath("$.secciones[0].categorias[0].texto").value("Java, SQL"));
    }

    @Test
    void rechazaDatosIncompletos() throws Exception {
        pedir("importar", "{\"texto\": \"  \"}").andExpect(status().isBadRequest());
        pedir("importar", "{\"texto\": \"" + "a".repeat(50_001) + "\"}").andExpect(status().isBadRequest());
        pedir("comparaciones", "{\"texto\": \"Java\", \"habilidades\": []}").andExpect(status().isBadRequest());
        pedir("comparaciones", "{\"texto\": \"Java\", \"habilidades\": [], \"cvs\": [{\"id\": 1}]}")
                .andExpect(status().isBadRequest());
        pedir("pdf", "{\"base\": \"QA\", \"contenido\": {\"nombre\": \" \"}}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("El CV necesita un nombre"));
    }

    @Test
    void rechazaLoQueHariaTrabajarDeMasAlMotor() throws Exception {
        String muchas = IntStream.range(0, 301).mapToObj(i -> "\"h" + i + "\"").collect(Collectors.joining(","));
        String larga = "\"" + "a".repeat(101) + "\"";
        String largo = "a".repeat(50_001);
        for (String habilidades : List.of(muchas, larga)) {
            pedir("habilidades", "{\"habilidades\": [" + habilidades + "]}").andExpect(status().isBadRequest());
            pedir("comparaciones", "{\"texto\": \"Java\", \"cvs\": [], \"habilidades\": [" + habilidades + "]}")
                    .andExpect(status().isBadRequest());
            pedir("vista-previa", "{\"contenido\": " + CV + ", \"habilidades\": [" + habilidades + "]}")
                    .andExpect(status().isBadRequest());
        }
        pedir("comparaciones", "{\"texto\": \"" + largo + "\", \"cvs\": [], \"habilidades\": []}")
                .andExpect(status().isBadRequest());
        String cvLargo = "{\"nombre\": \"Ana\", \"titulo\": \"" + largo + largo + "\"}";
        pedir("vista-previa", "{\"contenido\": " + cvLargo + ", \"habilidades\": []}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("El CV es demasiado largo"));
        pedir("pdf", "{\"base\": \"QA\", \"contenido\": " + cvLargo + "}").andExpect(status().isBadRequest());
        // una sección vacía no sale en el HTML, pero también cuenta
        pedir("vista-previa", "{\"habilidades\": [], \"contenido\": {\"nombre\": \"Ana\", \"secciones\": [{\"titulo\": \""
                + largo + largo + "\"}]}}").andExpect(status().isBadRequest());
        String cvs = "{\"id\": 1, \"base\": \"QA\", \"cubre\": []},".repeat(1000) + "{\"id\": 1, \"base\": \"QA\", \"cubre\": []}";
        pedir("comparaciones", "{\"texto\": \"Java\", \"habilidades\": [], \"cvs\": [" + cvs + "]}")
                .andExpect(status().isBadRequest());
    }

    private ResultActions pedir(String ruta, String cuerpo) throws Exception {
        return mvc.perform(post("/api/motor/" + ruta).contentType(MediaType.APPLICATION_JSON).content(cuerpo));
    }
}
