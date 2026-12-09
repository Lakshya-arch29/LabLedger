package com.labledger.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class CreateStudentRequestDto {

        private String loginId;

    @NotBlank(message = "Name is required")
    @Pattern(regexp = "^[a-zA-Z ]+$",
            message = "Name must contain only letters")
    private String name;

    public String getLoginId() {
        return loginId;
    }

    public void setLoginId(String loginId) {
        this.loginId = loginId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }
}
