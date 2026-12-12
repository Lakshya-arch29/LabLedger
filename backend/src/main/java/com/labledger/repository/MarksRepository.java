package com.labledger.repository;

import com.labledger.entity.Marks;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MarksRepository extends JpaRepository<Marks, Long> {

    boolean existsByExperimentId(Long experimentId);
}
