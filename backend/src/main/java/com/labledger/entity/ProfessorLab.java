package com.labledger.entity;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.persistence.*;
@Entity
@Table(name = "professor_lab",
        uniqueConstraints = @UniqueConstraint(name = "uq_professor_lab",
                columnNames = {"professor_id", "lab_id"}))
@Getter @Setter @NoArgsConstructor
public class ProfessorLab {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false) // relationship
    @JoinColumn(name = "professor_id", nullable = false) // make column in professor_lab named professor_id
    // and store pk of professor table in that
    // and it cant be null
    private Professor professor;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lab_id", nullable = false)
    private Lab lab;
}