package cl.calce.modelo;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "postulacion")
public class Postulacion {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "oferta_id")
    private Oferta oferta;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cv_id")
    private Cv cv;
    @Enumerated(EnumType.STRING)
    private Estado estado = Estado.GUARDADA;
    @Column(name = "pdf_enviado")
    private byte[] pdfEnviado;
    @Column(name = "enviada_en")
    private Instant enviadaEn;

    protected Postulacion() { }

    public Postulacion(Oferta oferta) {
        this.oferta = oferta;
    }

    /** Guarda el CV y el PDF exactos que recibió la empresa. */
    public void marcarEnviada(Cv cv, byte[] pdf, Instant cuando) {
        if (estado != Estado.GUARDADA) {
            throw new IllegalStateException("La postulación ya fue enviada");
        }
        this.cv = cv;
        this.pdfEnviado = pdf.clone();
        this.enviadaEn = cuando;
        this.estado = Estado.ENVIADA;
    }

    /** Avance de una postulación ya enviada. */
    public void cambiarEstado(Estado nuevo) {
        if (estado == Estado.GUARDADA) {
            throw new IllegalStateException("Primero registra el envío");
        }
        if (nuevo == Estado.GUARDADA) {
            throw new IllegalStateException("Una postulación enviada no vuelve a guardada");
        }
        this.estado = nuevo;
    }

    public Oferta getOferta() { return oferta; }
    public Long getId() { return id; }
    public Estado getEstado() { return estado; }
    public Cv getCv() { return cv; }
    public byte[] getPdfEnviado() { return pdfEnviado == null ? null : pdfEnviado.clone(); }
    public Instant getEnviadaEn() { return enviadaEn; }
}
