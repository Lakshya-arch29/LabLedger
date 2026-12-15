package com.labledger.dto;

import com.labledger.entity.RoleEnum;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;

import javax.management.relation.Role;
import java.time.Instant;

public class CreateUserResponseDto {
    @NotNull
    private String Username;

    private RoleEnum role;
    private Instant createdAt;
    private String message;

    public String getUsername() {
        return Username;
    }

    public void setUsername(String username) {
        Username = username;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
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
