package com.labledger.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.labledger.dto.CreateLabSessionRequestDto;
import com.labledger.dto.CreateLabSessionResponseDto;
import com.labledger.dto.UpdateLabSessionRequestDto;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.GlobalExceptionHandler;
import com.labledger.exception.InvalidRequestException;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.exception.SessionModificationNotAllowedException;
import com.labledger.service.LabSessionService;
import com.labledger.service.StudentService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class LabSessionControllerTest {

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @Mock
    private LabSessionService labSessionService;

    @Mock
    private StudentService studentService;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        objectMapper.registerModule(new JavaTimeModule());

        mockMvc = MockMvcBuilders
                .standaloneSetup(
                        new LabSessionController(labSessionService),
                        new StudentController(studentService, labSessionService)
                )
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private CreateLabSessionResponseDto sampleResponse() {
        return CreateLabSessionResponseDto.builder()
                .id(1L)
                .professorSubjectId(10L)
                .labId(20L)
                .labName("Systems Lab 1")
                .facultyId("FAC-101")
                .professorName("Dr. Rao")
                .batchId(30L)
                .batchName("COMP-A1")
                .subjectId(40L)
                .subjectCode("DBMS")
                .subjectName("Database Management Systems")
                .sessionDate(LocalDate.now().plusDays(1))
                .startTime(LocalTime.of(10, 0))
                .endTime(LocalTime.of(12, 0))
                .message("Lab session created successfully")
                .build();
    }

    @Test
    void createSession_returns201() throws Exception {
        CreateLabSessionRequestDto req = new CreateLabSessionRequestDto();
        req.setFaculty_id("FAC-101");
        req.setBatch_name("COMP-A1");
        req.setSubject_name("DBMS");
        req.setSessionDate(LocalDate.now().plusDays(1));
        req.setStartTime(LocalTime.of(10, 0));
        req.setEndTime(LocalTime.of(12, 0));

        when(labSessionService.createSession(any())).thenReturn(sampleResponse());

        mockMvc.perform(post("/api/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.labName").value("Systems Lab 1"))
                .andExpect(jsonPath("$.batchName").value("COMP-A1"));
    }

    @Test
    void createSession_returns400_onValidationError() throws Exception {
        CreateLabSessionRequestDto req = new CreateLabSessionRequestDto();
        // Missing required fields

        mockMvc.perform(post("/api/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.fieldErrors").isArray());
    }

    @Test
    void createSession_returns400_onInvalidTimeRange() throws Exception {
        CreateLabSessionRequestDto req = new CreateLabSessionRequestDto();
        req.setFaculty_id("FAC-101");
        req.setBatch_name("COMP-A1");
        req.setSubject_name("DBMS");
        req.setSessionDate(LocalDate.now().plusDays(1));
        req.setStartTime(LocalTime.of(12, 0));
        req.setEndTime(LocalTime.of(10, 0));

        when(labSessionService.createSession(any()))
                .thenThrow(new InvalidRequestException("End time must be after start time"));

        mockMvc.perform(post("/api/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("End time must be after start time"));
    }

    @Test
    void createSession_returns409_onOverlap() throws Exception {
        CreateLabSessionRequestDto req = new CreateLabSessionRequestDto();
        req.setFaculty_id("FAC-101");
        req.setBatch_name("COMP-A1");
        req.setSubject_name("DBMS");
        req.setSessionDate(LocalDate.now().plusDays(1));
        req.setStartTime(LocalTime.of(10, 0));
        req.setEndTime(LocalTime.of(12, 0));

        when(labSessionService.createSession(any()))
                .thenThrow(new DuplicateResourceException("Lab already has an overlapping session"));

        mockMvc.perform(post("/api/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict());
    }

    @Test
    void getSessions_withFilters_returns200() throws Exception {
        LocalDate date = LocalDate.now().plusDays(1);
        when(labSessionService.getSessions(20L, 30L, date)).thenReturn(List.of(sampleResponse()));

        mockMvc.perform(get("/api/sessions")
                        .param("labId", "20")
                        .param("batchId", "30")
                        .param("date", date.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1));
    }

    @Test
    void getSessions_invalidDateParam_returns400() throws Exception {
        mockMvc.perform(get("/api/sessions")
                        .param("date", "not-a-date"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void getSessionById_notFound_returns404() throws Exception {
        when(labSessionService.getSessionById(999L))
                .thenThrow(new ResourceNotFoundException("Lab session not found with id: 999"));

        mockMvc.perform(get("/api/sessions/999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void updateSession_attendanceMarked_returns409() throws Exception {
        UpdateLabSessionRequestDto req = new UpdateLabSessionRequestDto(
                "FAC-101", null, null, "COMP-A1", "DBMS",
                LocalDate.now().plusDays(1), LocalTime.of(14, 0), LocalTime.of(16, 0)
        );
        when(labSessionService.updateSession(eq(1L), any()))
                .thenThrow(new SessionModificationNotAllowedException(
                        "Cannot update lab session 1 because attendance has already been marked"));

        mockMvc.perform(put("/api/sessions/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("Cannot update lab session 1 because attendance has already been marked"));
    }

    @Test
    void deleteSession_returns204() throws Exception {
        mockMvc.perform(delete("/api/sessions/1"))
                .andExpect(status().isNoContent());
    }

    @Test
    void deleteSession_attendanceMarked_returns409() throws Exception {
        doThrow(new SessionModificationNotAllowedException(
                "Cannot delete lab session 1 because attendance has already been marked"))
                .when(labSessionService).deleteSession(1L);

        mockMvc.perform(delete("/api/sessions/1"))
                .andExpect(status().isConflict());
    }

    @Test
    void getStudentSessions_returns200() throws Exception {
        when(labSessionService.getSessionsByStudentRollNo("23101"))
                .thenReturn(List.of(sampleResponse()));

        mockMvc.perform(get("/api/students/23101/sessions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].batchName").value("COMP-A1"));
    }
}
