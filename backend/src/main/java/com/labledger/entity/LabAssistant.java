package com.labledger.entity;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.persistence.*;
import org.hibernate.engine.jdbc.batch.spi.Batch;
@Entity
@Table(name = "lab_assistant")
@Getter
@Setter @NoArgsConstructor
public class LabAssistant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private users user;

    @Column(name = "staff_id", nullable = false, unique = true, length = 20)
    private String staffId;

    @Column(nullable = false, length = 100)
    private String name;
    @Column(nullable = false)
    private Boolean isassigned = false;

    @Version
    @Column(name = "version", nullable = false)
    private Long version = 0L;

}