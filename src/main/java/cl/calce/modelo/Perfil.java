package cl.calce.modelo;

import jakarta.persistence.*;
import java.util.HashSet;
import java.util.Set;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "perfil")
public class Perfil {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String nombre;
    @JdbcTypeCode(SqlTypes.JSON)
    private Set<String> habilidades;
    private int version = 1;

    protected Perfil() { }

    public Perfil(String nombre, Set<String> habilidades) {
        this.nombre = nombre;
        this.habilidades = new HashSet<>(habilidades);
    }

    /** Al cambiar las habilidades, los CV anteriores quedan desactualizados. */
    public void actualizarHabilidades(Set<String> nuevas) {
        if (!habilidades.equals(nuevas)) {
            habilidades = new HashSet<>(nuevas);
            version++;
        }
    }

    public void cambiarNombre(String nuevo) { this.nombre = nuevo; }

    public Long getId() { return id; }
    public String getNombre() { return nombre; }
    public Set<String> getHabilidades() { return Set.copyOf(habilidades); }
    public int getVersion() { return version; }
}
