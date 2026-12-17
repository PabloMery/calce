package cl.calce.servicio;

import java.util.Set;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Comprueba que el "id_token" lo firmó Google, para Calce, y que no ha vencido. */
@Component
public class IdentidadGoogle {

    public record Persona(String googleId, String correo) { }

    private static final Set<String> EMISORES = Set.of("https://accounts.google.com", "accounts.google.com");

    private final String clienteId;
    private final NimbusJwtDecoder lector;

    @Autowired
    public IdentidadGoogle(@Value("${calce.google-client-id}") String clienteId) {
        this(clienteId, NimbusJwtDecoder.withJwkSetUri("https://www.googleapis.com/oauth2/v3/certs").build());
    }

    IdentidadGoogle(String clienteId, NimbusJwtDecoder lector) {
        this.clienteId = clienteId;
        this.lector = lector;
        OAuth2TokenValidator<Jwt> paraCalce = jwt -> esParaCalce(jwt)
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"));
        lector.setJwtValidator(new DelegatingOAuth2TokenValidator<>(new JwtTimestampValidator(), paraCalce));
    }

    public Persona verificar(String credencial) {
        if (clienteId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "El acceso con Google todavía no está configurado");
        }
        try {
            Jwt jwt = lector.decode(credencial);
            return new Persona(jwt.getSubject(), jwt.getClaimAsString("email"));
        } catch (BadJwtException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google no confirmó tu cuenta. Intenta de nuevo");
        } catch (JwtException e) { // no se pudieron leer las llaves públicas de Google
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "No se pudo consultar a Google");
        }
    }

    private boolean esParaCalce(Jwt jwt) {
        return EMISORES.contains(jwt.getClaimAsString("iss"))
                && jwt.getAudience() != null && jwt.getAudience().contains(clienteId)
                && jwt.getExpiresAt() != null && jwt.getSubject() != null
                && jwt.getClaimAsString("email") != null
                && Boolean.TRUE.equals(jwt.getClaimAsBoolean("email_verified"));
    }
}
