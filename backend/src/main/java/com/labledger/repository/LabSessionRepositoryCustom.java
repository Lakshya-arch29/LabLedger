package com.labledger.repository;

import com.labledger.entity.LabSession;

import java.time.LocalDate;
import java.util.List;

public interface LabSessionRepositoryCustom {

    List<LabSession> findAllFiltered(Long labId, Long batchId, LocalDate date);
}
