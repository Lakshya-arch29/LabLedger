package com.labledger.controller;

import com.labledger.dto.CreateLabRequestDto;
import com.labledger.dto.CreateLabResponseDto;
import com.labledger.security.AuthorizationService;
import com.labledger.service.LabService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/labs")
public class LabController {
    private final LabService labService;
    private final AuthorizationService authorizationService;

    LabController(LabService labService) {
        this(labService, null);
    }

    @Autowired
    public LabController(LabService labService, AuthorizationService authorizationService) {
        this.labService = labService;
        this.authorizationService = authorizationService;
    }

    @PostMapping
    @PreAuthorize("hasRole('HOD')")
    ResponseEntity<?> CreateALab(@RequestBody CreateLabRequestDto createLabRequestDto) {
        return ResponseEntity.ok(labService.createALab(createLabRequestDto));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR', 'LAB_ASSISTANT')")
    public ResponseEntity<List<CreateLabResponseDto>> getAllLabs(Authentication authentication) {
        List<CreateLabResponseDto> labs = labService.getAllLabs();
        if (authorizationService != null && authentication != null && authorizationService.isLabAssistant(authentication)) {
            Set<String> assignedLabNames = authorizationService.getAssignedLabNames(authentication);
            labs = labs.stream()
                    .filter(lab -> assignedLabNames.contains(lab.getName()))
                    .toList();
        }
        return ResponseEntity.ok(labs);
    }

    @DeleteMapping("/{name}")
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<Void> deleteLab(@PathVariable String name) {
        labService.deleteLab(name);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{name}/assistant/{staff_id}")
    @PreAuthorize("hasRole('HOD')")
    ResponseEntity<?> changeAssistant(@PathVariable String name,
                                      @PathVariable String staff_id,
                                      @RequestParam(value = "version", required = false) Long version) {
        CreateLabResponseDto response = labService.changeAssistant(name, staff_id, version);
        return ResponseEntity.ok(response);
    }
}
