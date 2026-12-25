package com.labledger.controller;

import com.labledger.dto.CreateProfessorRequestDto;
import com.labledger.dto.CreateProfessorResponseDto;
import com.labledger.dto.ProfessorExperimentStatusDto;
import com.labledger.dto.ProfessorSubjectResponseDto;
import com.labledger.service.ProfessorService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/professor")
public class ProfessorController {
    private  ProfessorService ProfessorService;

    ProfessorController(ProfessorService ProfessorService) {
        this.ProfessorService  = ProfessorService;
    }


    @PostMapping
    @PreAuthorize("hasRole('HOD')")
    ResponseEntity<?> createProfessor(@RequestBody CreateProfessorRequestDto dto) {
        try {
            CreateProfessorResponseDto response = ProfessorService.createProfessor(dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            // no such account, or the account isn't a Professor account
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        } catch (IllegalStateException e) {
            // profile already exists
            return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
        }
    }

    @GetMapping
    @PreAuthorize("hasRole('HOD')")
    ResponseEntity<List<CreateProfessorResponseDto>> getAllProfessors() {
        return ResponseEntity.ok(ProfessorService.getAllProfessors());
    }

    @GetMapping("/me/subjects")
    @PreAuthorize("hasRole('PROFESSOR')")
    public ResponseEntity<List<ProfessorSubjectResponseDto>> getMyAssignedSubjects(
            Authentication authentication) {
        return ResponseEntity.ok(ProfessorService.getAssignedSubjects(authentication.getName()));
    }

    @GetMapping("/me/subjects/{subjectName}/experiments/status")
    @PreAuthorize("hasRole('PROFESSOR')")
    public ResponseEntity<List<ProfessorExperimentStatusDto>> getMySubjectExperimentStatus(
            @PathVariable String subjectName,
            Authentication authentication) {
        return ResponseEntity.ok(
                ProfessorService.getExperimentStatusForSubject(authentication.getName(), subjectName)
        );
    }

}
