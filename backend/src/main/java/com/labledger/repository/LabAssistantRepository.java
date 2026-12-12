package com.labledger.repository;

import com.labledger.entity.LabAssistant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface LabAssistantRepository extends JpaRepository<LabAssistant, Long> {
    boolean existsBystaffId(String staffId);
    boolean existsByUserId(Long userId);

    @Query("SELECT l FROM LabAssistant l JOIN FETCH l.user ORDER BY l.id")
    List<LabAssistant> findAllWithDetails();

    LabAssistant findBystaffId(String staffId);
}
