package cl.calce.modelo;

import jakarta.persistence.*;
import java.util.Set;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "oferta")
public class Oferta {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String titulo;
    private String empresa;
    private String url;
    private String texto;
    @JdbcTypeCode(SqlTypes.JSON)
    private Set<String> requisitos;

    protected Oferta() { }

    public Oferta(String titulo, String empresa, String url, String texto, Set<String> requisitos) {
        this.titulo = titulo;
        this.empresa = empresa;
        this.url = url;
        this.texto = texto;
        this.requisitos = requisitos;
    }

    /** El texto y los requisitos no cambian: son lo que se comparó. */
    public void corregir(String titulo, String empresa, String url) {
        this.titulo = titulo;
        this.empresa = empresa;
        this.url = url;
    }

    public Long getId() { return id; }
    public String getTitulo() { return titulo; }
    public String getEmpresa() { return empresa; }
    public String getUrl() { return url; }
    public String getTexto() { return texto; }
    public Set<String> getRequisitos() { return requisitos; }
}
