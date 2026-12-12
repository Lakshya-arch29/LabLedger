package com.labledger.repository;

import com.labledger.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    boolean existsByLabSessionId(Long labSessionId);
}
