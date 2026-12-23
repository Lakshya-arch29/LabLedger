package com.labledger.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "experiment",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_experiment_subject_no",
                columnNames = {"subject_id", "exp_no"}
        )
)
@Getter
@Setter
@NoArgsConstructor
public class Experiment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "subject_id", nullable = false)
    private subject subject;

    @Column(name = "exp_no", nullable = false)
    private Short expNo;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(name = "max_marks", nullable = false)
    private Short maxMarks;

    @Version
    @Column(name = "version", nullable = false)
    private Long version = 0L;
}
