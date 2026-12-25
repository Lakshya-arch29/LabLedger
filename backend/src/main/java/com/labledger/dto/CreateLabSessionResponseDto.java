package com.labledger.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateLabSessionResponseDto {

    private Long id;
    private Long professorSubjectId;
    private Long labId;
    private String labName;
    private String facultyId;
    private String professorName;
    private Long batchId;
    private String batchName;
    private Long subjectId;
    private String subjectCode;
    private String subjectName;
    private Long experimentId;
    private Short experimentNo;
    private String experimentTitle;
    private LocalDate sessionDate;
    private LocalTime startTime;
    private LocalTime endTime;
    private Long version;
    private String message;
}
