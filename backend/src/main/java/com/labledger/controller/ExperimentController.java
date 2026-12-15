package com.labledger.controller;

import com.labledger.dto.CreateExperimentRequestDto;
import com.labledger.dto.ExperimentResponseDto;
import com.labledger.dto.UpdateExperimentRequestDto;
import com.labledger.service.ExperimentService;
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
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ExperimentController {

    private final ExperimentService experimentService;

    public ExperimentController(ExperimentService experimentService) {
        this.experimentService = experimentService;
    }

    @PostMapping("/subjects/{subjectName}/experiments")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR')")
    public ResponseEntity<ExperimentResponseDto> addExperiment(
            @PathVariable String subjectName,
            @Valid @RequestBody CreateExperimentRequestDto requestDto) {
        ExperimentResponseDto response = experimentService.addExperiment(subjectName, requestDto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/subjects/{subjectName}/experiments")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ExperimentResponseDto>> getExperimentsBySubject(
            @PathVariable String subjectName) {
        return ResponseEntity.ok(experimentService.getExperimentsBySubject(subjectName));
    }

    @PutMapping("/experiments/{id}")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR')")
    public ResponseEntity<ExperimentResponseDto> updateExperiment(
            @PathVariable Long id,
            @Valid @RequestBody UpdateExperimentRequestDto requestDto) {
        return ResponseEntity.ok(experimentService.updateExperiment(id, requestDto));
    }
}
