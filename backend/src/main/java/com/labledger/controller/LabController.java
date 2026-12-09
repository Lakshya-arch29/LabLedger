package com.labledger.controller;

import com.labledger.dto.CreateLabAssistantResponseDto;
import com.labledger.dto.CreateLabRequestDto;
import com.labledger.dto.CreateLabResponseDto;
import com.labledger.service.LabService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/Lab")
public class LabController {
    private LabService labService;

    LabController(LabService labService) {
        this.labService = labService;
    }
    @PostMapping
    ResponseEntity<?> CreateALab( @RequestBody CreateLabRequestDto
                                                    createLabRequestDto) {
        return ResponseEntity.ok(labService.createALab(createLabRequestDto));

    }
    @GetMapping
    public ResponseEntity<List<CreateLabResponseDto>> getAllLabs() {
        return ResponseEntity.ok(labService.getAllLabs());
    }
    @DeleteMapping("/{name}")
    public ResponseEntity<Void> deleteLab(@PathVariable String name) {

        labService.deleteLab(name);

        return ResponseEntity.noContent().build();
    }
}