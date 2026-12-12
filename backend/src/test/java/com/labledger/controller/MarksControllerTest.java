package com.labledger.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.labledger.dto.BulkMarkEntryDto;
import com.labledger.dto.BulkMarksRequestDto;
import com.labledger.dto.EnterMarkRequestDto;
import com.labledger.dto.ExperimentResponseDto;
import com.labledger.dto.MarkResponseDto;
import com.labledger.dto.MarksAuditLogResponseDto;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.GlobalExceptionHandler;
import com.labledger.exception.InvalidRequestException;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.service.MarksService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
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
class MarksControllerTest {

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @Mock
    private MarksService marksService;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        mockMvc = MockMvcBuilders
                .standaloneSetup(new MarksController(marksService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private MarkResponseDto sampleMarkResponse() {
        return MarkResponseDto.builder()
                .id(500L)
                .rollNo("23101")
                .studentName("Aarav Sharma")
                .batchName("COMP-A1")
                .experimentId(10L)
                .marksObtained((short) 18)
                .entered(true)
                .maxMarks((short) 20)
                .enteredByStaffId("LA-101")
                .message("Marks entered successfully")
                .build();
    }

    @Test
    void enterOrUpdateMark_returns200() throws Exception {
        EnterMarkRequestDto req = new EnterMarkRequestDto((short) 18, "LA-101");
        when(marksService.enterOrUpdateMark(eq(10L), eq("23101"), any())).thenReturn(sampleMarkResponse());

        mockMvc.perform(put("/api/experiments/10/marks/23101")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(500))
                .andExpect(jsonPath("$.marksObtained").value(18))
                .andExpect(jsonPath("$.enteredByStaffId").value("LA-101"));
    }

    @Test
    void enterOrUpdateMark_returns400_onNegativeMarks() throws Exception {
        EnterMarkRequestDto req = new EnterMarkRequestDto((short) -1, "LA-101");

        mockMvc.perform(put("/api/experiments/10/marks/23101")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));
    }

    @Test
    void bulkEnterMarks_returns201() throws Exception {
        BulkMarksRequestDto req = new BulkMarksRequestDto(
                "LA-101", null, "COMP-A1",
                List.of(new BulkMarkEntryDto("23101", (short) 18))
        );
        when(marksService.bulkEnterMarks(eq(10L), any())).thenReturn(List.of(sampleMarkResponse()));

        mockMvc.perform(post("/api/experiments/10/marks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$[0].rollNo").value("23101"));
    }

    @Test
    void bulkEnterMarks_returns409_whenAlreadyMarked() throws Exception {
        BulkMarksRequestDto req = new BulkMarksRequestDto(
                "LA-101", null, "COMP-A1",
                List.of(new BulkMarkEntryDto("23101", (short) 18))
        );
        when(marksService.bulkEnterMarks(eq(10L), any()))
                .thenThrow(new DuplicateResourceException("Bulk POST is for initial marking only"));

        mockMvc.perform(post("/api/experiments/10/marks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict());
    }

    @Test
    void getStudentMarks_returns200() throws Exception {
        when(marksService.getStudentMarks("23101", "DBMS")).thenReturn(List.of(sampleMarkResponse()));

        mockMvc.perform(get("/api/students/23101/marks").param("subjectName", "DBMS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].marksObtained").value(18));
    }

    @Test
    void getExperimentMarksByBatch_returns200_includingUnentered() throws Exception {
        MarkResponseDto unentered = MarkResponseDto.builder()
                .rollNo("23102")
                .studentName("Diya Patel")
                .entered(false)
                .marksObtained(null)
                .build();
        when(marksService.getExperimentMarksByBatch(10L, null, "COMP-A1"))
                .thenReturn(List.of(sampleMarkResponse(), unentered));

        mockMvc.perform(get("/api/experiments/10/marks").param("batchName", "COMP-A1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].entered").value(true))
                .andExpect(jsonPath("$[1].entered").value(false));
    }

    @Test
    void getExperimentMarksByBatch_returns400_whenBatchMissing() throws Exception {
        when(marksService.getExperimentMarksByBatch(10L, null, null))
                .thenThrow(new InvalidRequestException("Either batchId or batchName is required"));

        mockMvc.perform(get("/api/experiments/10/marks"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Either batchId or batchName is required"));
    }

    @Test
    void getMarkHistory_returns200() throws Exception {
        MarksAuditLogResponseDto audit = MarksAuditLogResponseDto.builder()
                .id(1L)
                .marksId(500L)
                .rollNo("23101")
                .oldValue(null)
                .newValue((short) 18)
                .changedByStaffId("LA-101")
                .changedAt(Instant.now())
                .build();
        when(marksService.getMarkHistory(500L)).thenReturn(List.of(audit));

        mockMvc.perform(get("/api/marks/500/history"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].newValue").value(18));
    }

    @Test
    void getMarkHistory_returns404_whenMissing() throws Exception {
        when(marksService.getMarkHistory(999L))
                .thenThrow(new ResourceNotFoundException("Marks record not found with id: 999"));

        mockMvc.perform(get("/api/marks/999/history"))
                .andExpect(status().isNotFound());
    }

    @Test
    void getRemainingExperiments_returns200() throws Exception {
        ExperimentResponseDto exp = ExperimentResponseDto.builder()
                .id(11L)
                .subjectCode("DBMS")
                .expNo((short) 2)
                .title("SQL Joins")
                .build();
        when(marksService.getRemainingExperiments("23101", null)).thenReturn(List.of(exp));

        mockMvc.perform(get("/api/students/23101/experiments/remaining"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("SQL Joins"));
    }
}
