package com.labledger.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ProfessorSubjectResponseDto {
    private Long id;
    private Long professorId;
    private String professorName;
    private String facultyId;
    private Long subjectId;
    private String subjectCode;
    private String subjectName;
}
