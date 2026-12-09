package com.labledger.repository;

import com.labledger.entity.Batch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
@Repository
public interface BatchRepository extends JpaRepository<Batch,Long> {

    Optional<Batch> findByName(String batchName);

   // List<Batch> getAllBatches();
}
