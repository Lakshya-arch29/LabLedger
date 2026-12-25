package com.labledger.repository;

import com.labledger.entity.Lab;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface LabRespository extends JpaRepository<Lab,Long> {

    Boolean existsByname(String name);

    boolean existsByName(String name);

    Optional<Lab> findByName(String name);

    List<Lab> findAllByAssistantId(Long assistantId);

    @Query("SELECT l FROM Lab l JOIN FETCH l.assistant")
    List<Lab> findAllWithAssistant();
}
