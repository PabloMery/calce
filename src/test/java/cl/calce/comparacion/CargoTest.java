package cl.calce.comparacion;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class CargoTest {

    @Test
    void reconoceElCargoPorElTituloOElComienzoDelTexto() {
        assertEquals(Cargo.PRUEBAS, Cargo.de("Analista QA Automatizador", "..."));
        assertEquals(Cargo.DESARROLLO, Cargo.de("Desarrollador/a Full Stack Junior", "..."));
        assertEquals(Cargo.DESARROLLO, Cargo.de("", "Data Developer Junior\nEmpresa"));
        assertEquals(Cargo.OTRO, Cargo.de(null, "Analista de Datos"));
    }

    /** Muchas ofertas nombran a QA como un área con la que se trabaja. */
    @Test
    void noMiraLoQueSeNombraMasAbajo() {
        String texto = "Desarrollador .NET. " + "x".repeat(100) + " Colaborar con Arquitectura, QA y Seguridad";

        assertEquals(Cargo.DESARROLLO, Cargo.de("", texto));
    }
}
