package com.labledger.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.labledger.dto.AttendanceEntryRequestDto;
import com.labledger.dto.BatchAttendanceSummaryResponseDto;
import com.labledger.dto.MarkAttendanceRequestDto;
import com.labledger.dto.RosterStudentDto;
import com.labledger.dto.SessionAttendanceResponseDto;
import com.labledger.dto.SessionRosterResponseDto;
import com.labledger.dto.StudentAttendanceResponseDto;
import com.labledger.entity.AttendanceEnum;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.GlobalExceptionHandler;
import com.labledger.exception.InvalidRequestException;
import com.labledger.service.AttendanceService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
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
class AttendanceControllerTest {

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @Mock
    private AttendanceService attendanceService;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        mockMvc = MockMvcBuilders
                .standaloneSetup(new AttendanceController(attendanceService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    private SessionAttendanceResponseDto sampleSessionAttendance() {
        return SessionAttendanceResponseDto.builder()
                .sessionId(100L)
                .batchName("COMP-A1")
                .subjectCode("DBMS")
                .sessionDate(LocalDate.of(2026, 12, 15))
                .totalStudents(2)
                .presentCount(1)
                .absentCount(1)
                .records(List.of())
                .build();
    }

    @Test
    void getSessionRoster_returns200() throws Exception {
        SessionRosterResponseDto roster = SessionRosterResponseDto.builder()
                .sessionId(100L)
                .labName("DSUJ-306")
                .batchName("COMP-A1")
                .attendanceMarked(false)
                .students(List.of(new RosterStudentDto("1", "Aarav")))
                .build();
        when(attendanceService.getSessionRoster(100L)).thenReturn(roster);

        mockMvc.perform(get("/api/sessions/100/roster"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.labName").value("DSUJ-306"))
                .andExpect(jsonPath("$.students[0].rollNo").value("1"));
    }

    @Test
    void submitAttendance_returns201() throws Exception {
        MarkAttendanceRequestDto req = new MarkAttendanceRequestDto(
                "LA-101",
                List.of(new AttendanceEntryRequestDto("1", AttendanceEnum.PRESENT))
        );
        when(attendanceService.submitAttendance(eq(100L), any())).thenReturn(sampleSessionAttendance());

        mockMvc.perform(post("/api/sessions/100/attendance")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.presentCount").value(1));
    }

    @Test
    void submitAttendance_returns409_whenAlreadyMarked() throws Exception {
        MarkAttendanceRequestDto req = new MarkAttendanceRequestDto(
                "LA-101",
                List.of(new AttendanceEntryRequestDto("1", AttendanceEnum.PRESENT))
        );
        when(attendanceService.submitAttendance(eq(100L), any()))
                .thenThrow(new DuplicateResourceException("Attendance has already been marked"));

        mockMvc.perform(post("/api/sessions/100/attendance")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict());
    }

    @Test
    void submitAttendance_returns400_whenMissingStudents() throws Exception {
        MarkAttendanceRequestDto req = new MarkAttendanceRequestDto(
                "LA-101",
                List.of(new AttendanceEntryRequestDto("1", AttendanceEnum.PRESENT))
        );
        when(attendanceService.submitAttendance(eq(100L), any()))
                .thenThrow(new InvalidRequestException("All students in the roster must be included"));

        mockMvc.perform(post("/api/sessions/100/attendance")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("All students in the roster must be included"));
    }

    @Test
    void updateAttendance_returns200() throws Exception {
        MarkAttendanceRequestDto req = new MarkAttendanceRequestDto(
                "LA-101",
                List.of(new AttendanceEntryRequestDto("1", AttendanceEnum.ABSENT))
        );
        when(attendanceService.updateAttendance(eq(100L), any())).thenReturn(sampleSessionAttendance());

        mockMvc.perform(put("/api/sessions/100/attendance")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk());
    }

    @Test
    void getSessionAttendance_returns200() throws Exception {
        when(attendanceService.getSessionAttendance(100L)).thenReturn(sampleSessionAttendance());

        mockMvc.perform(get("/api/sessions/100/attendance"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalStudents").value(2));
    }

    @Test
    void getStudentAttendance_returns200() throws Exception {
        StudentAttendanceResponseDto res = StudentAttendanceResponseDto.builder()
                .rollNo("1")
                .studentName("Aarav")
                .overallPercentage(75.0)
                .subjects(List.of())
                .build();
        when(attendanceService.getStudentAttendance("1", "DBMS")).thenReturn(res);

        mockMvc.perform(get("/api/students/1/attendance").param("subjectName", "DBMS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.overallPercentage").value(75.0));
    }

    @Test
    void getBatchAttendanceSummary_returns200() throws Exception {
        BatchAttendanceSummaryResponseDto res = BatchAttendanceSummaryResponseDto.builder()
                .batchId(40L)
                .batchName("COMP-A1")
                .subjectCode("DBMS")
                .students(List.of())
                .build();
        when(attendanceService.getBatchAttendanceSummary(40L, null, "DBMS")).thenReturn(res);

        mockMvc.perform(get("/api/batches/40/attendance").param("subjectName", "DBMS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.batchName").value("COMP-A1"));
    }
}
