package com.labledger.repository;

import com.labledger.entity.Experiment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ExperimentRepository extends JpaRepository<Experiment, Long> {

    @Query("SELECT e FROM Experiment e JOIN FETCH e.subject s WHERE s.id = :subjectId ORDER BY e.expNo ASC, e.id ASC")
    List<Experiment> findBySubjectIdWithDetails(@Param("subjectId") Long subjectId);

    @Query("SELECT e FROM Experiment e JOIN FETCH e.subject WHERE e.id = :id")
    Optional<Experiment> findByIdWithDetails(@Param("id") Long id);

    boolean existsBySubjectIdAndExpNo(Long subjectId, Short expNo);

    boolean existsBySubjectIdAndExpNoAndIdNot(Long subjectId, Short expNo, Long id);

    @Query("""
            SELECT e FROM Experiment e
            JOIN FETCH e.subject s
            WHERE EXISTS (
                SELECT 1 FROM LabSession ls
                WHERE ls.batch.id = :batchId
                  AND ls.professorSubject.subject.id = s.id
            )
              AND NOT EXISTS (
                SELECT 1 FROM Marks m
                WHERE m.experiment.id = e.id AND m.student.id = :studentId
            )
            ORDER BY s.code ASC, e.expNo ASC, e.id ASC
            """)
    List<Experiment> findRemainingByStudentId(@Param("studentId") Long studentId,
                                              @Param("batchId") Long batchId);

    @Query("""
            SELECT e FROM Experiment e
            JOIN FETCH e.subject s
            WHERE s.id = :subjectId
              AND EXISTS (
                SELECT 1 FROM LabSession ls
                WHERE ls.batch.id = :batchId
                  AND ls.professorSubject.subject.id = s.id
            )
              AND NOT EXISTS (
                SELECT 1 FROM Marks m
                WHERE m.experiment.id = e.id AND m.student.id = :studentId
            )
            ORDER BY e.expNo ASC, e.id ASC
            """)
    List<Experiment> findRemainingByStudentIdAndSubjectId(@Param("studentId") Long studentId,
                                                          @Param("subjectId") Long subjectId,
                                                          @Param("batchId") Long batchId);
}
