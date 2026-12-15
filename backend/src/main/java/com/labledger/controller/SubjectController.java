package com.labledger.controller;

import com.labledger.service.SubjectService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/subject")
public class SubjectController {
    private SubjectService subjectService;
    SubjectController(SubjectService subjectService) {
        this.subjectService =  subjectService;
    }
    @GetMapping
    @PreAuthorize("isAuthenticated()")
    List<?> getAllSubjects() {
        return subjectService.getAllsubject();
    }
}
