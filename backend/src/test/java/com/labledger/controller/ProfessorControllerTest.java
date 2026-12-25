package com.labledger.controller;

import com.labledger.dto.ProfessorExperimentStatusDto;
import com.labledger.dto.ProfessorSubjectResponseDto;
import com.labledger.exception.GlobalExceptionHandler;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.service.ProfessorService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ProfessorControllerTest {

    private MockMvc mockMvc;

    @Mock
    private ProfessorService professorService;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
                .standaloneSetup(new ProfessorController(professorService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void getMyAssignedSubjects_returns200() throws Exception {
        ProfessorSubjectResponseDto dto = new ProfessorSubjectResponseDto(
                20L, 5L, "Dr. Anjali", "FAC-014", 10L, "DBMS", "Database Management Systems"
        );
        when(professorService.getAssignedSubjects("prof.anjali")).thenReturn(List.of(dto));

        mockMvc.perform(get("/api/professor/me/subjects")
                        .principal(new TestingAuthenticationToken("prof.anjali", "pw", "ROLE_PROFESSOR")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].subjectCode").value("DBMS"))
                .andExpect(jsonPath("$[0].facultyId").value("FAC-014"));
    }

    @Test
    void getMySubjectExperimentStatus_returns200() throws Exception {
        ProfessorExperimentStatusDto exp1 = ProfessorExperimentStatusDto.builder()
                .id(101L)
                .subjectId(10L)
                .subjectCode("DBMS")
                .subjectName("Database Management Systems")
                .expNo((short) 1)
                .title("ER Modeling")
                .maxMarks((short) 20)
                .version(0L)
                .status("DONE")
                .gradedCount(3L)
                .build();
        when(professorService.getExperimentStatusForSubject("prof.anjali", "DBMS"))
                .thenReturn(List.of(exp1));

        mockMvc.perform(get("/api/professor/me/subjects/DBMS/experiments/status")
                        .principal(new TestingAuthenticationToken("prof.anjali", "pw", "ROLE_PROFESSOR")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("ER Modeling"))
                .andExpect(jsonPath("$[0].status").value("DONE"))
                .andExpect(jsonPath("$[0].gradedCount").value(3));
    }

    @Test
    void getMySubjectExperimentStatus_returns404_whenSubjectMissing() throws Exception {
        when(professorService.getExperimentStatusForSubject("prof.anjali", "NOPE"))
                .thenThrow(new ResourceNotFoundException("Subject not found: NOPE"));

        mockMvc.perform(get("/api/professor/me/subjects/NOPE/experiments/status")
                        .principal(new TestingAuthenticationToken("prof.anjali", "pw", "ROLE_PROFESSOR")))
                .andExpect(status().isNotFound());
    }
}
