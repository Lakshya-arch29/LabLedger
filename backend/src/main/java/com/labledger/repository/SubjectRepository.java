package com.labledger.repository;

import com.labledger.entity.subject;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SubjectRepository extends JpaRepository<subject, Long> {

    Optional<subject> findByCodeIgnoreCase(String code);

    List<subject> findAllByNameIgnoreCase(String name);
}
