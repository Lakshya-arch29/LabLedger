package com.labledger.entity;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.apache.catalina.User;
import jakarta.persistence.*;
@Entity
@Table(name = "professor")
@Getter @Setter @NoArgsConstructor
public class Professor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "faculty_id", nullable = false, unique = true, length = 20)
    private String facultyId;

    @Column(nullable = false, length = 100)
    private String name;
}