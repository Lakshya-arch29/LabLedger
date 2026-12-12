package com.labledger.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ProfessorLabResponseDto {
    private Long professorId;
    private String professorName;
    private String facultyId;
}
