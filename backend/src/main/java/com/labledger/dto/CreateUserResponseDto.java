package com.labledger.dto;

import com.labledger.entity.RoleEnum;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;

import javax.management.relation.Role;
import java.time.Instant;

public class CreateUserResponseDto {
    @NotNull
    private String loginId;
    private String passwordHash;
    private RoleEnum role;
    private Instant createdAt;

    public String getLoginId() {
        return loginId;
    }

    public void setLoginId(String loginId) {
        this.loginId = loginId;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public RoleEnum getRole() {
        return role;
    }

    public void setRole(RoleEnum role) {
        this.role = role;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
