package com.labledger.controller;

import com.labledger.dto.CreateStudentResponseDto;
import com.labledger.entity.Batch;
import com.labledger.exception.UserNotFoundException;
import com.labledger.service.BatchService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/batch")
public class BatchController {
    BatchService batchService;
    BatchController(BatchService batchService) {
        this.batchService = batchService;
    }
    @GetMapping
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR', 'LAB_ASSISTANT')")
    ResponseEntity<?> getAllBatches() {
        try {
            List<Batch> b = batchService.getAllBatches();
            return ResponseEntity.status(HttpStatus.OK).body(b);
        }
        catch(IllegalStateException e) {
           return  ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        }


    }
    @GetMapping("/{batch_id}/students")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR', 'LAB_ASSISTANT')")
    ResponseEntity<?> getBatchRoster(@PathVariable Long batch_id) {
        try {
            return ResponseEntity.status(HttpStatus.FOUND).body(batchService.BatchRoster(batch_id));
        }
        catch(UserNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e);
        }

    }
}
