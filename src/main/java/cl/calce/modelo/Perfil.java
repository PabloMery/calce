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

    protected Perfil() { }

    public Perfil(String nombre, Set<String> habilidades) {
        this.nombre = nombre;
        this.habilidades = new HashSet<>(habilidades);
    }

    public void actualizarHabilidades(Set<String> nuevas) {
        habilidades = new HashSet<>(nuevas);
    }

    public void cambiarNombre(String nuevo) { this.nombre = nuevo; }

    public Long getId() { return id; }
    public String getNombre() { return nombre; }
    public Set<String> getHabilidades() { return Set.copyOf(habilidades); }
}
