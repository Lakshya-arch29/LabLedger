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
}
