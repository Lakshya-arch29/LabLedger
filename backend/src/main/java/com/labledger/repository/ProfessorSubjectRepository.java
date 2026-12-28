package com.labledger.repository;

import com.labledger.entity.ProfessorSubject;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProfessorSubjectRepository extends JpaRepository<ProfessorSubject, Long> {

    boolean existsByProfessorIdAndSubjectId(Long professorId, Long subjectId);

    Optional<ProfessorSubject> findByProfessorIdAndSubjectId(Long professorId, Long subjectId);

    @Query("""
            SELECT ps FROM ProfessorSubject ps
            JOIN FETCH ps.professor
            JOIN FETCH ps.subject
            WHERE ps.subject.id = :subjectId
            ORDER BY ps.id
            """)
    List<ProfessorSubject> findBySubjectIdWithDetails(@Param("subjectId") Long subjectId);

    @Query("""
            SELECT ps FROM ProfessorSubject ps
            JOIN FETCH ps.professor
            JOIN FETCH ps.subject
            WHERE ps.professor.id = :professorId
            ORDER BY ps.id
            """)
    List<ProfessorSubject> findAllByProfessorIdWithDetails(@Param("professorId") Long professorId);

    @Query("""
            SELECT ps FROM ProfessorSubject ps
            JOIN FETCH ps.professor
            JOIN FETCH ps.subject
            ORDER BY ps.id
            """)
    List<ProfessorSubject> findAllWithDetails();

    @Query("""
            SELECT ps FROM ProfessorSubject ps
            JOIN FETCH ps.professor
            JOIN FETCH ps.subject
            WHERE ps.professor.id = :professorId AND ps.subject.id = :subjectId
            """)
    Optional<ProfessorSubject> findByProfessorIdAndSubjectIdWithDetails(
            @Param("professorId") Long professorId,
            @Param("subjectId") Long subjectId
    );
}
