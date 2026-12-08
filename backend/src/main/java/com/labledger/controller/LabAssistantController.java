package com.labledger.controller;

import com.labledger.dto.CreateLabAssistantRequestDto;
import com.labledger.dto.CreateLabAssistantResponseDto;
import com.labledger.service.LabAssistantService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/lab-assistants")
public class LabAssistantController {

    private final LabAssistantService labAssistantService;

    LabAssistantController(LabAssistantService labAssistantService) {
        this.labAssistantService = labAssistantService;
    }

    @PostMapping
    ResponseEntity<?> createLabAssistant(@RequestBody CreateLabAssistantRequestDto dto) {
        try {
            CreateLabAssistantResponseDto response = labAssistantService.createLabAssistant(dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            // no such account, or the account isn't a LAB_ASSISTANT account
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        } catch (IllegalStateException e) {
            // profile already exists
            return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
        }
    }

    @GetMapping
    ResponseEntity<List<CreateLabAssistantResponseDto>> getAllLabAssistants() {
        return ResponseEntity.ok(labAssistantService.getAllLabAssistants());
    }
}
