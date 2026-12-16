package cl.calce.modelo;

import jakarta.persistence.*;
import java.util.Set;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "cv")
public class Cv {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "perfil_id")
    private Perfil perfil;
    @Enumerated(EnumType.STRING)
    private BaseCv base;
    private boolean adaptado;
    private String nombre;
    @JdbcTypeCode(SqlTypes.JSON)
    private ContenidoCv contenido;
    @JdbcTypeCode(SqlTypes.JSON)
    private Set<String> cubre;

    protected Cv() { }

    public Cv(Perfil perfil, BaseCv base, boolean adaptado, ContenidoCv contenido, Set<String> cubre) {
        this.perfil = perfil;
        this.base = base;
        this.adaptado = adaptado;
        this.contenido = contenido;
        this.cubre = cubre;
    }

    public void editar(ContenidoCv contenido, Set<String> cubre) {
        this.contenido = contenido;
        this.cubre = cubre;
    }

    public void renombrar(String nombre) {
        this.nombre = nombre;
    }

    public Long getId() { return id; }
    public BaseCv getBase() { return base; }
    public boolean isAdaptado() { return adaptado; }
    public String getNombre() { return nombre; }
    public ContenidoCv getContenido() { return contenido; }
    public Set<String> getCubre() { return cubre; }
}
