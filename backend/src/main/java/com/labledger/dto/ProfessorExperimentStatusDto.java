package com.labledger.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProfessorExperimentStatusDto {
    private Long id;
    private Long subjectId;
    private String subjectCode;
    private String subjectName;
    private Short expNo;
    private String title;
    private Short maxMarks;
    private Long version;
    private String status;
    private long gradedCount;
}
