package com.labledger.repository;

import com.labledger.entity.student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<student, Long> {

    boolean existsByUserId(Long userId);

    @Query("SELECT s FROM student s JOIN FETCH s.batch WHERE s.user.id = :userId")
    Optional<student> findByUserIdWithDetails(@Param("userId") Long userId);

    @Query("SELECT s FROM student s JOIN FETCH s.batch JOIN FETCH s.user ORDER BY s.id")
    List<student> findAllWithDetails();

    @Query("SELECT s FROM student s JOIN FETCH s.batch JOIN FETCH s.user WHERE s.id = :id")
    Optional<student> findByIdWithDetails(@Param("id") Long id);
    @Query("SELECT s FROM student s JOIN FETCH s.batch JOIN FETCH s.user WHERE s.rollNo = :rollNo")
    Optional<student> findByRollNoWithDetails(@Param("rollNo") String rollNo);

    List<student> findByBatch_id(Long id);

    @Query("SELECT s FROM student s JOIN FETCH s.batch WHERE s.batch.id = :batchId ORDER BY s.id ASC")
    List<student> findByBatchIdWithDetails(@Param("batchId") Long batchId);

    @Query("SELECT s FROM student s JOIN FETCH s.batch WHERE s.rollNo IN :rollNos")
    List<student> findByRollNoInWithDetails(@Param("rollNos") Collection<String> rollNos);

    @Query("SELECT s.batch.name, COUNT(s) FROM student s WHERE s.batch.name IN :batchNames GROUP BY s.batch.name")
    List<Object[]> countGroupedByBatchNames(@Param("batchNames") Collection<String> batchNames);
}