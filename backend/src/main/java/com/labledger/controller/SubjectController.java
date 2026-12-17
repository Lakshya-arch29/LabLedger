package com.labledger.controller;

import com.labledger.dto.ProfessorSubjectResponseDto;
import com.labledger.service.SubjectService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/subject")
public class SubjectController {
    private final SubjectService subjectService;

    SubjectController(SubjectService subjectService) {
        this.subjectService = subjectService;
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    List<?> getAllSubjects() {
        return subjectService.getAllsubject();
    }

    @PostMapping("/{subjectName}/professors/{facultyId}")
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<ProfessorSubjectResponseDto> assignProfessor(
            @PathVariable String subjectName,
            @PathVariable String facultyId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(subjectService.assignProfessor(subjectName, facultyId));
    }

    @DeleteMapping("/{subjectName}/professors/{facultyId}")
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<Void> removeProfessor(
            @PathVariable String subjectName,
            @PathVariable String facultyId) {
        subjectService.removeProfessor(subjectName, facultyId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{subjectName}/professors")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR', 'LAB_ASSISTANT')")
    public ResponseEntity<List<ProfessorSubjectResponseDto>> getProfessors(@PathVariable String subjectName) {
        return ResponseEntity.ok(subjectService.getProfessors(subjectName));
    }
}
