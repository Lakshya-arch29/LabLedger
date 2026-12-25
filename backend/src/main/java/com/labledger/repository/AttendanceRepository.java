package com.labledger.repository;

import com.labledger.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    boolean existsByLabSessionId(Long labSessionId);

    @Query("""
            SELECT a FROM Attendance a
            JOIN FETCH a.student s
            JOIN FETCH a.markedBy
            WHERE a.labSession.id = :sessionId
            ORDER BY s.rollNo ASC
            """)
    List<Attendance> findByLabSessionIdWithDetails(@Param("sessionId") Long sessionId);

    @Query("""
            SELECT a FROM Attendance a
            JOIN FETCH a.labSession ls
            JOIN FETCH ls.professorSubject ps
            JOIN FETCH ps.subject subj
            WHERE a.student.id = :studentId
            ORDER BY subj.code ASC, ls.sessionDate ASC, ls.startTime ASC
            """)
    List<Attendance> findByStudentIdWithDetails(@Param("studentId") Long studentId);

    @Query("""
            SELECT a FROM Attendance a
            JOIN FETCH a.labSession ls
            JOIN FETCH ls.professorSubject ps
            JOIN FETCH ps.subject subj
            WHERE a.student.id = :studentId AND subj.id = :subjectId
            ORDER BY ls.sessionDate ASC, ls.startTime ASC
            """)
    List<Attendance> findByStudentIdAndSubjectIdWithDetails(@Param("studentId") Long studentId,
                                                            @Param("subjectId") Long subjectId);

    @Query("""
            SELECT a FROM Attendance a
            JOIN FETCH a.labSession ls
            JOIN FETCH ls.professorSubject ps
            JOIN FETCH ps.subject subj
            WHERE a.student.id = :studentId
              AND subj.id = :subjectId
              AND ls.sessionDate BETWEEN :startDate AND :endDate
            ORDER BY ls.sessionDate ASC, ls.startTime ASC
            """)
    List<Attendance> findByStudentIdAndSubjectIdAndDateRange(@Param("studentId") Long studentId,
                                                             @Param("subjectId") Long subjectId,
                                                             @Param("startDate") java.time.LocalDate startDate,
                                                             @Param("endDate") java.time.LocalDate endDate);

    @Query("""
            SELECT a FROM Attendance a
            JOIN FETCH a.student s
            JOIN FETCH a.labSession ls
            WHERE ls.batch.id = :batchId
            """)
    List<Attendance> findByBatchIdWithDetails(@Param("batchId") Long batchId);

    @Query("""
            SELECT a FROM Attendance a
            JOIN FETCH a.student s
            JOIN FETCH a.labSession ls
            JOIN FETCH ls.professorSubject ps
            WHERE ls.batch.id = :batchId AND ps.subject.id = :subjectId
            """)
    List<Attendance> findByBatchIdAndSubjectIdWithDetails(@Param("batchId") Long batchId,
                                                          @Param("subjectId") Long subjectId);
}
