package com.labledger.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UpdateExperimentRequestDto {

    @JsonAlias({"expNo"})
    @NotNull(message = "exp_no is required")
    @Positive(message = "exp_no must be greater than 0")
    private Short exp_no;

    @NotBlank(message = "title is required")
    @Size(max = 120, message = "title must not exceed 120 characters")
    private String title;

    @JsonAlias({"maxMarks"})
    @NotNull(message = "max_marks is required")
    @Positive(message = "max_marks must be greater than 0")
    private Short max_marks;

    private Long version;

    public UpdateExperimentRequestDto(Short exp_no, String title, Short max_marks) {
        this.exp_no = exp_no;
        this.title = title;
        this.max_marks = max_marks;
    }
}
