package com.labledger.repository;

import com.labledger.entity.Marks;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface MarksRepository extends JpaRepository<Marks, Long> {

    boolean existsByExperimentId(Long experimentId);

    @Query("""
            SELECT m FROM Marks m
            JOIN FETCH m.student s
            JOIN FETCH s.batch
            JOIN FETCH m.experiment e
            JOIN FETCH e.subject
            JOIN FETCH m.enteredBy
            WHERE m.id = :id
            """)
    Optional<Marks> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT m FROM Marks m
            JOIN FETCH m.student s
            JOIN FETCH s.batch
            JOIN FETCH m.experiment e
            JOIN FETCH e.subject
            JOIN FETCH m.enteredBy
            WHERE s.id = :studentId AND e.id = :experimentId
            """)
    Optional<Marks> findByStudentIdAndExperimentIdWithDetails(@Param("studentId") Long studentId,
                                                              @Param("experimentId") Long experimentId);

    @Query("""
            SELECT m FROM Marks m
            JOIN FETCH m.student s
            WHERE m.experiment.id = :experimentId AND s.id IN :studentIds
            """)
    List<Marks> findByExperimentIdAndStudentIdIn(@Param("experimentId") Long experimentId,
                                                 @Param("studentIds") Collection<Long> studentIds);

    @Query("""
            SELECT m FROM Marks m
            JOIN FETCH m.student s
            JOIN FETCH s.batch
            JOIN FETCH m.experiment e
            JOIN FETCH e.subject subj
            JOIN FETCH m.enteredBy
            WHERE s.id = :studentId
            ORDER BY subj.code ASC, e.expNo ASC, e.id ASC
            """)
    List<Marks> findByStudentIdWithDetails(@Param("studentId") Long studentId);

    @Query("""
            SELECT m FROM Marks m
            JOIN FETCH m.student s
            JOIN FETCH s.batch
            JOIN FETCH m.experiment e
            JOIN FETCH e.subject subj
            JOIN FETCH m.enteredBy
            WHERE s.id = :studentId AND subj.id = :subjectId
            ORDER BY e.expNo ASC, e.id ASC
            """)
    List<Marks> findByStudentIdAndSubjectIdWithDetails(@Param("studentId") Long studentId,
                                                       @Param("subjectId") Long subjectId);

    @Query("""
            SELECT m FROM Marks m
            JOIN FETCH m.student s
            JOIN FETCH s.batch b
            JOIN FETCH m.experiment e
            JOIN FETCH e.subject
            JOIN FETCH m.enteredBy
            WHERE e.id = :experimentId AND b.id = :batchId
            ORDER BY s.id ASC
            """)
    List<Marks> findByExperimentIdAndBatchIdWithDetails(@Param("experimentId") Long experimentId,
                                                        @Param("batchId") Long batchId);

    @Query("""
            SELECT m.experiment.id, COUNT(m.id)
            FROM Marks m
            WHERE m.experiment.subject.id = :subjectId
              AND m.student.batch.id IN :batchIds
            GROUP BY m.experiment.id
            """)
    List<Object[]> countMarksByExperimentForSubjectAndBatches(@Param("subjectId") Long subjectId,
                                                              @Param("batchIds") Collection<Long> batchIds);

    @Query("""
            SELECT m.experiment.id, COUNT(m.id), AVG(m.marksObtained)
            FROM Marks m
            WHERE m.experiment.subject.id = :subjectId
              AND m.student.batch.id = :batchId
            GROUP BY m.experiment.id
            """)
    List<Object[]> findBatchMarksSummaryForSubject(@Param("subjectId") Long subjectId,
                                                   @Param("batchId") Long batchId);
}
