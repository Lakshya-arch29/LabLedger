package com.labledger.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class CreateStudentRequestDto {

    private String username;

    @NotBlank(message = "Name is required")
    @Pattern(regexp = "^[a-zA-Z ]+$",
            message = "Name must contain only letters")
    private String name;

    @NotBlank(message = "Division is required")
    @Pattern(regexp = "^[AaBbCcDd]$",
            message = "Division must be A, B, C, or D")
    private String division;

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDivision() {
        return division;
    }

    public void setDivision(String division) {
        this.division = division;
    }
}
