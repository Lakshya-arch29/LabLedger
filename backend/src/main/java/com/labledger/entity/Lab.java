package com.labledger.entity;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.apache.catalina.User;
import jakarta.persistence.*;
@Entity
@Table(name = "lab")
@Getter @Setter @NoArgsConstructor
public class Lab {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)

    private String name;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "assistant_id", nullable = false)
    private LabAssistant assistant;

    @Version
    @Column(name = "version", nullable = false)
    private Long version = 0L;
}
