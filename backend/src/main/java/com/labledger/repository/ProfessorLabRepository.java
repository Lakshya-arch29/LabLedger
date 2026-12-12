package com.labledger.repository;

import com.labledger.entity.Lab;
import com.labledger.entity.ProfessorLab;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProfessorLabRepository extends JpaRepository<ProfessorLab, Long> {

    boolean existsByProfessorIdAndLabId(Long professorId, Long labId);

    Optional<ProfessorLab> findByProfessorIdAndLabId(Long professorId, Long labId);

    List<ProfessorLab> findByLab(Lab lab);

    void deleteByProfessorIdAndLabId(Long professorId, Long labId);

    @Query("SELECT pl FROM ProfessorLab pl JOIN FETCH pl.professor JOIN FETCH pl.lab WHERE pl.professor.id = :professorId")
    List<ProfessorLab> findAllByProfessorIdWithDetails(@Param("professorId") Long professorId);

    @Query("SELECT pl FROM ProfessorLab pl JOIN FETCH pl.professor JOIN FETCH pl.lab WHERE pl.professor.id = :professorId AND pl.lab.id = :labId")
    Optional<ProfessorLab> findByProfessorIdAndLabIdWithDetails(@Param("professorId") Long professorId, @Param("labId") Long labId);
}
