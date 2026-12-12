package com.labledger.repository;

import com.labledger.entity.MarksAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface MarksAuditLogRepository extends JpaRepository<MarksAuditLog, Long> {

    @Query("""
            SELECT a FROM MarksAuditLog a
            JOIN FETCH a.marks m
            JOIN FETCH m.student s
            JOIN FETCH m.experiment e
            JOIN FETCH e.subject
            JOIN FETCH a.changedBy
            WHERE m.id = :marksId
            ORDER BY a.changedAt ASC, a.id ASC
            """)
    List<MarksAuditLog> findByMarksIdWithDetailsOrderByChangedAtAsc(@Param("marksId") Long marksId);
}
