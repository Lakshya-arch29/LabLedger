package com.labledger.entity;
import jakarta.persistence.*;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.apache.catalina.User;

@Entity
@Table(name = "student")
@Getter @Setter @NoArgsConstructor
public class student {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)

    private users user;

    @Column(name = "roll_no", nullable = false, unique = true, length = 20)

    private String rollNo;

    @Column(nullable = false, length = 100)
    @Pattern(regexp = "^[a-zA-Z ]+$",
            message = "Name must contain only letters")
    private String name;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "batch_id", nullable = false)
    private Batch batch;
}