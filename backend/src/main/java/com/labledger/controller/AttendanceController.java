package com.labledger.controller;

import com.labledger.dto.AttendanceCalendarDayDto;
import com.labledger.dto.BatchAttendanceSummaryResponseDto;
import com.labledger.dto.MarkAttendanceRequestDto;
import com.labledger.dto.SessionAttendanceResponseDto;
import com.labledger.dto.SessionRosterResponseDto;
import com.labledger.dto.StudentAttendanceResponseDto;
import com.labledger.service.AttendanceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @GetMapping("/sessions/{id}/roster")
    @PreAuthorize("hasRole('LAB_ASSISTANT') and @authz.isAssistantAssignedToSession(#id, authentication)")
    public ResponseEntity<SessionRosterResponseDto> getSessionRoster(@PathVariable Long id) {
        return ResponseEntity.ok(attendanceService.getSessionRoster(id));
    }

    @PostMapping("/sessions/{id}/attendance")
    @PreAuthorize("hasRole('LAB_ASSISTANT') and @authz.isAssistantAssignedToSession(#id, authentication) and @authz.isCurrentAssistantStaffId(#requestDto.staffId, authentication)")
    public ResponseEntity<SessionAttendanceResponseDto> submitAttendance(
            @PathVariable Long id,
            @Valid @RequestBody MarkAttendanceRequestDto requestDto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(attendanceService.submitAttendance(id, requestDto));
    }

    @PutMapping("/sessions/{id}/attendance")
    @PreAuthorize("hasRole('LAB_ASSISTANT') and @authz.isAssistantAssignedToSession(#id, authentication) and @authz.isCurrentAssistantStaffId(#requestDto.staffId, authentication)")
    public ResponseEntity<SessionAttendanceResponseDto> updateAttendance(
            @PathVariable Long id,
            @Valid @RequestBody MarkAttendanceRequestDto requestDto) {
        return ResponseEntity.ok(attendanceService.updateAttendance(id, requestDto));
    }

    @GetMapping("/sessions/{id}/attendance")
    @PreAuthorize("hasRole('HOD') or (hasRole('PROFESSOR') and @authz.isProfessorAssignedToSession(#id, authentication)) or (hasRole('LAB_ASSISTANT') and @authz.isAssistantAssignedToSession(#id, authentication))")
    public ResponseEntity<SessionAttendanceResponseDto> getSessionAttendance(@PathVariable Long id) {
        return ResponseEntity.ok(attendanceService.getSessionAttendance(id));
    }

    @GetMapping("/students/{rollNo}/attendance")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR', 'LAB_ASSISTANT') or (hasRole('STUDENT') and @authz.isSelfStudent(#rollNo, authentication))")
    public ResponseEntity<StudentAttendanceResponseDto> getStudentAttendance(
            @PathVariable String rollNo,
            @RequestParam(required = false) String subjectName) {
        return ResponseEntity.ok(attendanceService.getStudentAttendance(rollNo, subjectName));
    }

    @GetMapping("/students/{rollNo}/attendance/calendar")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR', 'LAB_ASSISTANT') or (hasRole('STUDENT') and @authz.isSelfStudent(#rollNo, authentication))")
    public ResponseEntity<List<AttendanceCalendarDayDto>> getStudentAttendanceCalendar(
            @PathVariable String rollNo,
            @RequestParam String subjectName,
            @RequestParam String month) {
        return ResponseEntity.ok(attendanceService.getStudentAttendanceCalendar(rollNo, subjectName, month));
    }

    @GetMapping("/batches/{id}/attendance")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR')")
    public ResponseEntity<BatchAttendanceSummaryResponseDto> getBatchAttendanceSummary(
            @PathVariable Long id,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) String subjectName) {
        return ResponseEntity.ok(attendanceService.getBatchAttendanceSummary(id, subjectId, subjectName));
    }
}
