package com.labledger.controller;

import com.labledger.dto.CreateLabRequestDto;
import com.labledger.dto.CreateLabResponseDto;
import com.labledger.dto.ProfessorLabResponseDto;
import com.labledger.service.LabService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/labs")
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

    @PutMapping("/{name}/assistant/{staff_id}")
    ResponseEntity<?> changeAssistant(@PathVariable String name,
                                     @PathVariable String staff_id) {
        CreateLabResponseDto response = labService.changeAssistant(name, staff_id);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{name}/{faculty_id}")
    ResponseEntity<?> assignProfessor(@PathVariable String name,
                                      @PathVariable String faculty_id) {
        ProfessorLabResponseDto response = labService.assignProfessor(name, faculty_id);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @DeleteMapping("/{name}/professors/{faculty_id}")
    ResponseEntity<Void> removeProfessor(@PathVariable String name,
                                         @PathVariable String faculty_id) {
        labService.removeProfessor(name, faculty_id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{name}/professors")
    ResponseEntity<List<ProfessorLabResponseDto>> getProfessors(@PathVariable String name) {
        return ResponseEntity.ok(labService.getProfessors(name));
    }
}