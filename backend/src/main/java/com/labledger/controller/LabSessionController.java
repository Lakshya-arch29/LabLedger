package com.labledger.controller;

import com.labledger.dto.CreateLabSessionRequestDto;
import com.labledger.dto.CreateLabSessionResponseDto;
import com.labledger.dto.UpdateLabSessionRequestDto;
import com.labledger.service.LabSessionService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/sessions")
public class LabSessionController {

    private final LabSessionService labSessionService;

    public LabSessionController(LabSessionService labSessionService) {
        this.labSessionService = labSessionService;
    }

    @PostMapping
    public ResponseEntity<CreateLabSessionResponseDto> createSession(
            @Valid @RequestBody CreateLabSessionRequestDto requestDto) {
        CreateLabSessionResponseDto response = labSessionService.createSession(requestDto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<CreateLabSessionResponseDto>> getSessions(
            @RequestParam(required = false) Long labId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(labSessionService.getSessions(labId, batchId, date));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CreateLabSessionResponseDto> getSessionById(@PathVariable Long id) {
        return ResponseEntity.ok(labSessionService.getSessionById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<CreateLabSessionResponseDto> updateSession(
            @PathVariable Long id,
            @Valid @RequestBody UpdateLabSessionRequestDto requestDto) {
        return ResponseEntity.ok(labSessionService.updateSession(id, requestDto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSession(@PathVariable Long id) {
        labSessionService.deleteSession(id);
        return ResponseEntity.noContent().build();
    }
}
