package com.labledger.controller;

import com.labledger.dto.CreateLabSessionRequestDto;
import com.labledger.dto.CreateLabSessionResponseDto;
import com.labledger.dto.UpdateLabSessionRequestDto;
import com.labledger.security.AuthorizationService;
import com.labledger.service.LabSessionService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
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
import java.util.Set;

@RestController
@RequestMapping("/api/sessions")
public class LabSessionController {

    private final LabSessionService labSessionService;
    private final AuthorizationService authorizationService;

    public LabSessionController(LabSessionService labSessionService) {
        this(labSessionService, null);
    }

    @Autowired
    public LabSessionController(LabSessionService labSessionService,
                                AuthorizationService authorizationService) {
        this.labSessionService = labSessionService;
        this.authorizationService = authorizationService;
    }

    @PostMapping
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<CreateLabSessionResponseDto> createSession(
            @Valid @RequestBody CreateLabSessionRequestDto requestDto) {
        CreateLabSessionResponseDto response = labSessionService.createSession(requestDto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR', 'LAB_ASSISTANT')")
    public ResponseEntity<List<CreateLabSessionResponseDto>> getSessions(
            @RequestParam(required = false) Long labId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            Authentication authentication) {
        if (authorizationService != null && authentication != null && authorizationService.isLabAssistant(authentication)) {
            Set<Long> assignedLabIds = authorizationService.getAssignedLabIds(authentication);
            if (labId != null && !assignedLabIds.contains(labId)) {
                throw new AccessDeniedException("You can only view sessions for labs assigned to you");
            }
            List<CreateLabSessionResponseDto> sessions = labSessionService.getSessions(labId, batchId, date)
                    .stream()
                    .filter(s -> assignedLabIds.contains(s.getLabId()))
                    .toList();
            return ResponseEntity.ok(sessions);
        }
        if (authorizationService != null && authentication != null && authorizationService.isProfessor(authentication)) {
            String facultyId = authorizationService.getCurrentFacultyId(authentication).orElse("");
            List<CreateLabSessionResponseDto> sessions = labSessionService.getSessions(labId, batchId, date)
                    .stream()
                    .filter(s -> s.getFacultyId() != null && s.getFacultyId().equalsIgnoreCase(facultyId))
                    .toList();
            return ResponseEntity.ok(sessions);
        }
        return ResponseEntity.ok(labSessionService.getSessions(labId, batchId, date));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('HOD') or (hasRole('PROFESSOR') and @authz.isProfessorAssignedToSession(#id, authentication)) or (hasRole('LAB_ASSISTANT') and @authz.isAssistantAssignedToSession(#id, authentication))")
    public ResponseEntity<CreateLabSessionResponseDto> getSessionById(@PathVariable Long id) {
        return ResponseEntity.ok(labSessionService.getSessionById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<CreateLabSessionResponseDto> updateSession(
            @PathVariable Long id,
            @Valid @RequestBody UpdateLabSessionRequestDto requestDto) {
        return ResponseEntity.ok(labSessionService.updateSession(id, requestDto));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<Void> deleteSession(@PathVariable Long id) {
        labSessionService.deleteSession(id);
        return ResponseEntity.noContent().build();
    }
}
