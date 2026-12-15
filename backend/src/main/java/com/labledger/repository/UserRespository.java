package com.labledger.repository;

import com.labledger.entity.users;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.data.jpa.repository.JpaRepository;


import java.util.Optional;

public interface UserRespository extends JpaRepository<users, Long> {
    boolean existsByLoginId(String loginId);

    Optional<users> findByLoginId(String loginId);


    boolean existsByUsername(@NotBlank @Size(max = 40) String username);
}
