package com.labledger.controller;

import com.labledger.dto.BulkMarksRequestDto;
import com.labledger.dto.EnterMarkRequestDto;
import com.labledger.dto.ExperimentResponseDto;
import com.labledger.dto.MarkResponseDto;
import com.labledger.dto.MarksAuditLogResponseDto;
import com.labledger.dto.StudentExperimentMarkOverviewDto;
import com.labledger.service.MarksService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class MarksController {

    private final MarksService marksService;

    public MarksController(MarksService marksService) {
        this.marksService = marksService;
    }

    @PutMapping("/experiments/{id}/marks/{rollNo}")
    @PreAuthorize("hasRole('LAB_ASSISTANT') and @authz.isCurrentAssistantStaffId(#requestDto.staffId, authentication)")
    public ResponseEntity<MarkResponseDto> enterOrUpdateMark(
            @PathVariable Long id,
            @PathVariable String rollNo,
            @Valid @RequestBody EnterMarkRequestDto requestDto) {
        return ResponseEntity.ok(marksService.enterOrUpdateMark(id, rollNo, requestDto));
    }

    @PostMapping("/experiments/{id}/marks")
    @PreAuthorize("hasRole('LAB_ASSISTANT') and @authz.isCurrentAssistantStaffId(#requestDto.staffId, authentication)")
    public ResponseEntity<List<MarkResponseDto>> bulkEnterMarks(
            @PathVariable Long id,
            @Valid @RequestBody BulkMarksRequestDto requestDto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(marksService.bulkEnterMarks(id, requestDto));
    }

    @GetMapping("/students/{rollNo}/marks")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR', 'LAB_ASSISTANT') or (hasRole('STUDENT') and @authz.isSelfStudent(#rollNo, authentication))")
    public ResponseEntity<List<MarkResponseDto>> getStudentMarks(
            @PathVariable String rollNo,
            @RequestParam(required = false) String subjectName) {
        return ResponseEntity.ok(marksService.getStudentMarks(rollNo, subjectName));
    }

    @GetMapping("/students/{rollNo}/marks/overview")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR', 'LAB_ASSISTANT') or (hasRole('STUDENT') and @authz.isSelfStudent(#rollNo, authentication))")
    public ResponseEntity<List<StudentExperimentMarkOverviewDto>> getStudentMarksOverview(
            @PathVariable String rollNo,
            @RequestParam String subjectName) {
        return ResponseEntity.ok(marksService.getStudentMarksOverview(rollNo, subjectName));
    }

    @GetMapping("/experiments/{id}/marks")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR', 'LAB_ASSISTANT')")
    public ResponseEntity<List<MarkResponseDto>> getExperimentMarksByBatch(
            @PathVariable Long id,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) String batchName) {
        return ResponseEntity.ok(marksService.getExperimentMarksByBatch(id, batchId, batchName));
    }

    @GetMapping("/marks/{id}/history")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR')")
    public ResponseEntity<List<MarksAuditLogResponseDto>> getMarkHistory(@PathVariable Long id) {
        return ResponseEntity.ok(marksService.getMarkHistory(id));
    }

    @GetMapping("/students/{rollNo}/experiments/remaining")
    @PreAuthorize("hasAnyRole('HOD', 'PROFESSOR', 'LAB_ASSISTANT') or (hasRole('STUDENT') and @authz.isSelfStudent(#rollNo, authentication))")
    public ResponseEntity<List<ExperimentResponseDto>> getRemainingExperiments(
            @PathVariable String rollNo,
            @RequestParam(required = false) String subjectName) {
        return ResponseEntity.ok(marksService.getRemainingExperiments(rollNo, subjectName));
    }
}
