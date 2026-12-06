package com.labledger.repository;

import com.labledger.entity.batch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.lang.ScopedValue;
import java.util.Optional;

public interface BatchRepository extends JpaRepository<batch,Long> {

    Optional<batch> findByName(String batchName);
}
