package cl.calce;

import cl.calce.servicio.CuentaService;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class CalceApplication {
    public static void main(String[] args) {
        var calce = SpringApplication.run(CalceApplication.class, args);
        // con --crear-codigos=3 los muestra y termina, sin quedar encendido
        String cantidad = calce.getEnvironment().getProperty("crear-codigos");
        if (cantidad != null) {
            try (calce) {
                calce.getBean(CuentaService.class).crearCodigos(Integer.parseInt(cantidad))
                        .forEach(System.out::println);
            }
        }
        // con --borrar-cuenta=correo borra esa cuenta y sus códigos, y termina
        String correo = calce.getEnvironment().getProperty("borrar-cuenta");
        if (correo != null) {
            try (calce) {
                System.out.println("Cuentas borradas: " + calce.getBean(CuentaService.class).borrarPorCorreo(correo));
            }
        }
    }
}
