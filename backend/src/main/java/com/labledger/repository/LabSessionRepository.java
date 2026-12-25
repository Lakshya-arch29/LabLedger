package com.labledger.repository;

import com.labledger.entity.LabAssistant;
import com.labledger.entity.LabSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

public interface LabSessionRepository extends JpaRepository<LabSession, Long>, LabSessionRepositoryCustom {

        @Query("""
                        SELECT ls FROM LabSession ls
                        JOIN FETCH ls.professorSubject ps
                        JOIN FETCH ps.professor
                        JOIN FETCH ps.subject
                        JOIN FETCH ls.lab l
                        JOIN FETCH l.assistant
                        JOIN FETCH ls.batch
                        LEFT JOIN FETCH ls.experiment
                        WHERE ls.id = :id
                        """)
        Optional<LabSession> findByIdWithDetails(@Param("id") Long id);

        @Query("""
                        SELECT ls FROM LabSession ls
                        JOIN FETCH ls.professorSubject ps
                        JOIN FETCH ps.professor
                        JOIN FETCH ps.subject
                        JOIN FETCH ls.lab l
                        JOIN FETCH l.assistant
                        JOIN FETCH ls.batch b
                        LEFT JOIN FETCH ls.experiment
                        WHERE b.id = :batchId
                        ORDER BY ls.sessionDate ASC, ls.startTime ASC, ls.id ASC
                        """)
        List<LabSession> findByBatchIdWithDetails(@Param("batchId") Long batchId);

        @Query("""
                        SELECT ls FROM LabSession ls
                        JOIN FETCH ls.lab l
                        WHERE l.id = :labId
                          AND ls.sessionDate = :sessionDate
                          AND ls.startTime < :endTime
                          AND ls.endTime > :startTime
                        """)
        List<LabSession> findOverlappingLabSessions(@Param("labId") Long labId,
                        @Param("sessionDate") LocalDate sessionDate,
                        @Param("startTime") LocalTime startTime,
                        @Param("endTime") LocalTime endTime);

        @Query("""
                        SELECT ls FROM LabSession ls
                        JOIN FETCH ls.lab l
                        WHERE l.id = :labId
                          AND ls.sessionDate = :sessionDate
                          AND ls.startTime < :endTime
                          AND ls.endTime > :startTime
                          AND ls.id <> :excludeSessionId
                        """)
        List<LabSession> findOverlappingLabSessionsExcludingId(@Param("labId") Long labId,
                        @Param("sessionDate") LocalDate sessionDate,
                        @Param("startTime") LocalTime startTime,
                        @Param("endTime") LocalTime endTime,
                        @Param("excludeSessionId") Long excludeSessionId);

        @Query("""
                        SELECT ls FROM LabSession ls
                        JOIN FETCH ls.batch b
                        WHERE b.id = :batchId
                          AND ls.sessionDate = :sessionDate
                          AND ls.startTime < :endTime
                          AND ls.endTime > :startTime
                        """)
        List<LabSession> findOverlappingBatchSessions(@Param("batchId") Long batchId,
                        @Param("sessionDate") LocalDate sessionDate,
                        @Param("startTime") LocalTime startTime,
                        @Param("endTime") LocalTime endTime);

        @Query("""
                        SELECT ls FROM LabSession ls
                        JOIN FETCH ls.batch b
                        WHERE b.id = :batchId
                          AND ls.sessionDate = :sessionDate
                          AND ls.startTime < :endTime
                          AND ls.endTime > :startTime
                          AND ls.id <> :excludeSessionId
                        """)
        List<LabSession> findOverlappingBatchSessionsExcludingId(@Param("batchId") Long batchId,
                        @Param("sessionDate") LocalDate sessionDate,
                        @Param("startTime") LocalTime startTime,
                        @Param("endTime") LocalTime endTime,
                        @Param("excludeSessionId") Long excludeSessionId);

        @Query("""
                        SELECT ls FROM LabSession ls
                        JOIN FETCH ls.professorSubject ps
                        JOIN FETCH ps.professor p
                        WHERE p.id = :professorId
                          AND ls.sessionDate = :sessionDate
                          AND ls.startTime < :endTime
                          AND ls.endTime > :startTime
                        """)
        List<LabSession> findOverlappingProfessorSessions(@Param("professorId") Long professorId,
                        @Param("sessionDate") LocalDate sessionDate,
                        @Param("startTime") LocalTime startTime,
                        @Param("endTime") LocalTime endTime);

        @Query("""
                        SELECT ls FROM LabSession ls
                        JOIN FETCH ls.professorSubject ps
                        JOIN FETCH ps.professor p
                        WHERE p.id = :professorId
                          AND ls.sessionDate = :sessionDate
                          AND ls.startTime < :endTime
                          AND ls.endTime > :startTime
                          AND ls.id <> :excludeSessionId
                        """)
        List<LabSession> findOverlappingProfessorSessionsExcludingId(@Param("professorId") Long professorId,
                        @Param("sessionDate") LocalDate sessionDate,
                        @Param("startTime") LocalTime startTime,
                        @Param("endTime") LocalTime endTime,
                        @Param("excludeSessionId") Long excludeSessionId);

        @Query("""
                        SELECT COUNT(ls) > 0 FROM LabSession ls
                        JOIN ls.professorSubject ps
                        JOIN ls.lab l
                        WHERE ls.batch.id = :batchId
                          AND ps.subject.id = :subjectId
                          AND l.assistant.id = :assistantId
                        """)
        boolean existsForBatchSubjectAndAssistant(@Param("batchId") Long batchId,
                        @Param("subjectId") Long subjectId,
                        @Param("assistantId") Long assistantId);

        @Query("""
                        SELECT DISTINCT ls.batch.id FROM LabSession ls
                        WHERE ls.professorSubject.id = :professorSubjectId
                        """)
        List<Long> findDistinctBatchIdsByProfessorSubjectId(@Param("professorSubjectId") Long professorSubjectId);

        @Query("""
                        SELECT DISTINCT e FROM LabSession ls
                        JOIN ls.experiment e
                        WHERE ls.professorSubject.id = :professorSubjectId
                        ORDER BY e.expNo ASC, e.id ASC
                        """)
        List<com.labledger.entity.Experiment> findDistinctExperimentsByProfessorSubjectId(
                        @Param("professorSubjectId") Long professorSubjectId);

        @Query("""
                        SELECT ls.experiment.id, MIN(ls.sessionDate)
                        FROM LabSession ls
                        WHERE ls.batch.id = :batchId
                          AND ls.professorSubject.subject.id = :subjectId
                          AND ls.experiment IS NOT NULL
                        GROUP BY ls.experiment.id
                        """)
        List<Object[]> findEarliestSessionDatesByBatchAndSubject(@Param("batchId") Long batchId,
                        @Param("subjectId") Long subjectId);

        @Query("""
                        SELECT MIN(ls.sessionDate)
                        FROM LabSession ls
                        WHERE ls.batch.id = :batchId
                          AND ls.experiment.id = :experimentId
                        """)
        LocalDate findEarliestSessionDateForBatchAndExperiment(@Param("batchId") Long batchId,
                        @Param("experimentId") Long experimentId);

}
