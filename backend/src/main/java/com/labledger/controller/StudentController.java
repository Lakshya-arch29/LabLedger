package com.labledger.controller;

import com.labledger.dto.CreateLabSessionResponseDto;
import com.labledger.dto.CreateStudentRequestDto;
import com.labledger.dto.CreateStudentResponseDto;
import com.labledger.security.AuthorizationService;
import com.labledger.service.LabSessionService;
import com.labledger.service.StudentService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/students")
public class StudentController {

    private final StudentService studentService;
    private final LabSessionService labSessionService;
    private final AuthorizationService authorizationService;

    StudentController(StudentService studentService, LabSessionService labSessionService) {
        this(studentService, labSessionService, null);
    }

    @Autowired
    public StudentController(StudentService studentService,
                             LabSessionService labSessionService,
                             AuthorizationService authorizationService) {
        this.studentService = studentService;
        this.labSessionService = labSessionService;
        this.authorizationService = authorizationService;
    }

    @PostMapping
    @PreAuthorize("hasRole('HOD')")
    ResponseEntity<?> createStudent(@Valid @RequestBody CreateStudentRequestDto dto) {
        try {
            CreateStudentResponseDto response = studentService.createStudent(dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            // no such account, or the account isn't a STUDENT account
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        } catch (IllegalStateException e) {
            // profile already exists
            return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
        }
    }
    @GetMapping
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR')")
    ResponseEntity<List<CreateStudentResponseDto>> getAllStudents() {
        return ResponseEntity.ok(studentService.getAllStudents());
    }

    @GetMapping("/{rollNo}")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR', 'LAB_ASSISTANT') or (hasRole('STUDENT') and @authz.isSelfStudent(#rollNo, authentication))")
    ResponseEntity<?> getStudentByRollNo(@PathVariable String rollNo) {
       return ResponseEntity.ok(studentService.getStudentByRollNo(rollNo));
    }

    @GetMapping("/{rollNo}/sessions")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR', 'LAB_ASSISTANT') or (hasRole('STUDENT') and @authz.isSelfStudent(#rollNo, authentication))")
    ResponseEntity<List<CreateLabSessionResponseDto>> getStudentSessions(
            @PathVariable String rollNo,
            Authentication authentication) {
        List<CreateLabSessionResponseDto> sessions = labSessionService.getSessionsByStudentRollNo(rollNo);
        if (authorizationService != null && authentication != null && authorizationService.isLabAssistant(authentication)) {
            Set<Long> assignedLabIds = authorizationService.getAssignedLabIds(authentication);
            sessions = sessions.stream()
                    .filter(s -> assignedLabIds.contains(s.getLabId()))
                    .toList();
        } else if (authorizationService != null && authentication != null && authorizationService.isProfessor(authentication)) {
            String facultyId = authorizationService.getCurrentFacultyId(authentication).orElse("");
            sessions = sessions.stream()
                    .filter(s -> s.getFacultyId() != null && s.getFacultyId().equalsIgnoreCase(facultyId))
                    .toList();
        }
        return ResponseEntity.ok(sessions);
    }
}