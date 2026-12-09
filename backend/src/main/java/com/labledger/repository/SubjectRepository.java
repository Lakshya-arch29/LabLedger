package com.labledger.repository;

import com.labledger.entity.subject;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SubjectRepository extends JpaRepository<subject,Long> {
}
