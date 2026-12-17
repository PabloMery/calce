package cl.calce.servicio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Date;
import java.util.function.UnaryOperator;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.web.server.ResponseStatusException;

/** Con llaves propias en lugar de las de Google: no sale a internet. */
class IdentidadGoogleTest {

    private final KeyPair llaves = llaves();
    private final IdentidadGoogle identidad = identidad("calce");

    @Test
    void aceptaUnTokenDeGoogleParaCalce() throws Exception {
        var persona = identidad.verificar(token(llaves, c -> c));

        assertEquals("123", persona.googleId());
        assertEquals("ana@ejemplo.cl", persona.correo());
    }

    @Test
    void rechazaLosQueNoSirven() throws Exception {
        rechaza(401, token(llaves, c -> c.audience("otra-aplicacion")));
        rechaza(401, token(llaves, c -> c.issuer("https://ejemplo.cl")));
        rechaza(401, token(llaves, c -> c.expirationTime(Date.from(Instant.now().minusSeconds(3600)))));
        rechaza(401, token(llaves, c -> c.expirationTime(null)));
        rechaza(401, token(llaves, c -> c.claim("email_verified", false)));
        rechaza(401, token(llaves(), c -> c)); // lo firmó otro
        rechaza(401, "no es un token");
    }

    @Test
    void sinConfigurarLoDice() {
        var e = assertThrows(ResponseStatusException.class, () -> identidad("").verificar("x"));
        assertEquals(503, e.getStatusCode().value());
    }

    private void rechaza(int estado, String token) {
        var e = assertThrows(ResponseStatusException.class, () -> identidad.verificar(token));
        assertEquals(estado, e.getStatusCode().value());
    }

    private IdentidadGoogle identidad(String clienteId) {
        return new IdentidadGoogle(clienteId,
                NimbusJwtDecoder.withPublicKey((RSAPublicKey) llaves.getPublic()).build());
    }

    private static String token(KeyPair firma, UnaryOperator<JWTClaimsSet.Builder> cambio) throws Exception {
        var datos = new JWTClaimsSet.Builder().issuer("https://accounts.google.com").audience("calce").subject("123")
                .claim("email", "ana@ejemplo.cl").claim("email_verified", true)
                .expirationTime(Date.from(Instant.now().plusSeconds(600)));
        var jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.RS256), cambio.apply(datos).build());
        jwt.sign(new RSASSASigner(firma.getPrivate()));
        return jwt.serialize();
    }

    private static KeyPair llaves() {
        try {
            var generador = KeyPairGenerator.getInstance("RSA");
            generador.initialize(2048);
            return generador.generateKeyPair();
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
