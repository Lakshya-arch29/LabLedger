package com.labledger.repository;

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
            JOIN FETCH ls.professorLab pl
            JOIN FETCH pl.professor
            JOIN FETCH pl.lab
            JOIN FETCH ls.batch
            JOIN FETCH ls.subject
            WHERE ls.id = :id
            """)
    Optional<LabSession> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT ls FROM LabSession ls
            JOIN FETCH ls.professorLab pl
            JOIN FETCH pl.professor
            JOIN FETCH pl.lab
            JOIN FETCH ls.batch b
            JOIN FETCH ls.subject
            WHERE b.id = :batchId
            ORDER BY ls.sessionDate ASC, ls.startTime ASC, ls.id ASC
            """)
    List<LabSession> findByBatchIdWithDetails(@Param("batchId") Long batchId);

    @Query("""
            SELECT ls FROM LabSession ls
            JOIN FETCH ls.professorLab pl
            JOIN FETCH pl.lab l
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
            JOIN FETCH ls.professorLab pl
            JOIN FETCH pl.lab l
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
            JOIN FETCH ls.professorLab pl
            JOIN FETCH pl.professor p
            JOIN FETCH pl.lab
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
            JOIN FETCH ls.professorLab pl
            JOIN FETCH pl.professor p
            JOIN FETCH pl.lab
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
}
