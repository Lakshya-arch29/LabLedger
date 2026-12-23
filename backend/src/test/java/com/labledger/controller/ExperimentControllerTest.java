package com.labledger.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.labledger.dto.CreateExperimentRequestDto;
import com.labledger.dto.ExperimentResponseDto;
import com.labledger.dto.UpdateExperimentRequestDto;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.GlobalExceptionHandler;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.service.ExperimentService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ExperimentControllerTest {

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @Mock
    private ExperimentService experimentService;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        mockMvc = MockMvcBuilders
                .standaloneSetup(new ExperimentController(experimentService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private ExperimentResponseDto sampleResponse() {
        return ExperimentResponseDto.builder()
                .id(1L)
                .subjectId(10L)
                .subjectCode("DBMS")
                .subjectName("Database Management Systems")
                .expNo((short) 1)
                .title("ER Modeling")
                .maxMarks((short) 20)
                .message("Experiment created successfully")
                .build();
    }

    @Test
    void addExperiment_returns201() throws Exception {
        CreateExperimentRequestDto req = new CreateExperimentRequestDto((short) 1, "ER Modeling", (short) 20);
        when(experimentService.addExperiment(eq("Database Management Systems"), any())).thenReturn(sampleResponse());

        mockMvc.perform(post("/api/subjects/Database Management Systems/experiments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.subjectName").value("Database Management Systems"))
                .andExpect(jsonPath("$.expNo").value(1));
    }

    @Test
    void addExperiment_returns400_onValidationError() throws Exception {
        CreateExperimentRequestDto req = new CreateExperimentRequestDto((short) 0, "", (short) -5);

        mockMvc.perform(post("/api/subjects/DBMS/experiments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.fieldErrors").isArray());
    }

    @Test
    void addExperiment_returns409_onDuplicateExpNo() throws Exception {
        CreateExperimentRequestDto req = new CreateExperimentRequestDto((short) 1, "ER Modeling", (short) 20);
        when(experimentService.addExperiment(eq("DBMS"), any()))
                .thenThrow(new DuplicateResourceException("Experiment number 1 already exists"));

        mockMvc.perform(post("/api/subjects/DBMS/experiments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict());
    }

    @Test
    void getExperimentsBySubject_returns200() throws Exception {
        when(experimentService.getExperimentsBySubject("DBMS")).thenReturn(List.of(sampleResponse()));

        mockMvc.perform(get("/api/subjects/DBMS/experiments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("ER Modeling"));
    }

    @Test
    void getExperimentsBySubject_returns404_whenSubjectMissing() throws Exception {
        when(experimentService.getExperimentsBySubject("NOPE"))
                .thenThrow(new ResourceNotFoundException("Subject not found: NOPE"));

        mockMvc.perform(get("/api/subjects/NOPE/experiments"))
                .andExpect(status().isNotFound());
    }

    @Test
    void updateExperiment_returns200() throws Exception {
        UpdateExperimentRequestDto req = new UpdateExperimentRequestDto((short) 1, "Updated ER", (short) 25);
        ExperimentResponseDto updated = sampleResponse();
        updated.setTitle("Updated ER");
        updated.setMaxMarks((short) 25);

        when(experimentService.updateExperiment(eq(1L), any())).thenReturn(updated);

        mockMvc.perform(put("/api/experiments/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated ER"))
                .andExpect(jsonPath("$.maxMarks").value(25));
    }

    @Test
    void updateExperiment_returns409_whenMarksAlreadyExist() throws Exception {
        UpdateExperimentRequestDto req = new UpdateExperimentRequestDto((short) 1, "Updated ER", (short) 25);
        when(experimentService.updateExperiment(eq(1L), any()))
                .thenThrow(new IllegalStateException("Cannot update experiment 1 because marks have already been entered"));

        mockMvc.perform(put("/api/experiments/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("Cannot update experiment 1 because marks have already been entered"));
    }

    @Test
    void updateExperiment_returns409_onOptimisticLockConflict() throws Exception {
        UpdateExperimentRequestDto req = new UpdateExperimentRequestDto((short) 1, "Updated ER", (short) 25, 0L);
        when(experimentService.updateExperiment(eq(1L), any()))
                .thenThrow(new jakarta.persistence.OptimisticLockException(
                        "Experiment #1 was modified by another user. Please refresh and try again."));

        mockMvc.perform(put("/api/experiments/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message")
                        .value("Experiment #1 was modified by another user. Please refresh and try again."));
    }
}
