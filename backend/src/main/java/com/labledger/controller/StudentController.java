package com.labledger.controller;

import com.labledger.dto.CreateStudentRequestDto;
import com.labledger.dto.CreateStudentResponseDto;
import com.labledger.service.StudentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/students")
public class StudentController {

    private final StudentService studentService;

    StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    @PostMapping
    ResponseEntity<?> createStudent(@RequestBody CreateStudentRequestDto dto) {
        try {
            CreateStudentResponseDto response = studentService.createStudent(dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            // no such account, or the account isn't a STUDENT account
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        } catch (IllegalStateException e) {
            // profile already exists
            return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
        }
    }
    @GetMapping
    ResponseEntity<List<CreateStudentResponseDto>> getAllStudents() {
        return ResponseEntity.ok(studentService.getAllStudents());
    }

    @GetMapping("/{rollNo}")
    ResponseEntity<?> getStudentByRollNo(@PathVariable String rollNo) {
        try {
            return ResponseEntity.ok(studentService.getStudentByRollNo(rollNo));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        }
    }
}