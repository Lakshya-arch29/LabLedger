package com.labledger.repository;

import com.labledger.entity.users;
import org.springframework.data.jpa.repository.JpaRepository;

import java.lang.ScopedValue;
import java.util.Optional;

public interface UserRespository extends JpaRepository<users, Long> {
    boolean existsByLoginId(String loginId);

    Optional<Long> getIdByLoginId(String loginId);
    Optional<users> findByLoginId(String loginId);


}
