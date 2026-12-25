package com.labledger.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UpdateLabSessionRequestDto {

    @NotBlank(message = "faculty_id is required")
    private String faculty_id;

    // Optional when professor is assigned to only one lab; required if assigned to multiple labs
    private String lab_name;

    private Long labId;

    @NotBlank(message = "Batch name is required")
    private String batch_name;

    @NotBlank(message = "Subject name is required")
    private String subject_name;

    // Optional: which experiment is taught in this session
    private Long experimentId;

    @NotNull(message = "Session date is required")
    @FutureOrPresent(message = "Session date cannot be in the past")
    private LocalDate sessionDate;

    @NotNull(message = "Start time is required")
    private LocalTime startTime;

    @NotNull(message = "End time is required")
    private LocalTime endTime;

    private Long version;

    public UpdateLabSessionRequestDto(String faculty_id,
                                      String lab_name,
                                      Long labId,
                                      String batch_name,
                                      String subject_name,
                                      LocalDate sessionDate,
                                      LocalTime startTime,
                                      LocalTime endTime) {
        this.faculty_id = faculty_id;
        this.lab_name = lab_name;
        this.labId = labId;
        this.batch_name = batch_name;
        this.subject_name = subject_name;
        this.sessionDate = sessionDate;
        this.startTime = startTime;
        this.endTime = endTime;
    }
}
