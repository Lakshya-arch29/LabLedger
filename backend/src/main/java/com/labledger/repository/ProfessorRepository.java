package com.labledger.repository;

import com.labledger.entity.Professor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ProfessorRepository extends JpaRepository<Professor,Long> {
    boolean existsByfacultyId(String facultyId);

    @Query("SELECT p FROM Professor p JOIN FETCH p.user ORDER BY p.id")
    List<Professor> findAllWithDetails();

    Professor findByFacultyId(String facultyId);

    Optional<Professor> findByUserId(Long userId);
}
