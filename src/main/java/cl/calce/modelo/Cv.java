package cl.calce.modelo;

import jakarta.persistence.*;
import java.util.Map;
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
    @Column(name = "version_perfil")
    private int versionPerfil;
    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, Object> contenido;
    @JdbcTypeCode(SqlTypes.JSON)
    private Set<String> cubre;

    protected Cv() { }

    public Cv(Perfil perfil, BaseCv base, Map<String, Object> contenido, Set<String> cubre) {
        this.perfil = perfil;
        this.base = base;
        this.versionPerfil = perfil.getVersion();
        this.contenido = contenido;
        this.cubre = cubre;
    }

    public void actualizarCubre(Set<String> nuevo) { this.cubre = nuevo; }

    public Long getId() { return id; }
    public BaseCv getBase() { return base; }
    public int getVersionPerfil() { return versionPerfil; }
    public Map<String, Object> getContenido() { return contenido; }
    public Set<String> getCubre() { return cubre; }
}
