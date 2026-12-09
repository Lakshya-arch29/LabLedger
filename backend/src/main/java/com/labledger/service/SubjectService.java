package com.labledger.service;

import com.labledger.dto.CreateSubjectResponseDto;
import com.labledger.entity.subject;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.repository.SubjectRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class SubjectService {
    private SubjectRepository subjectRepository;
    SubjectService(SubjectRepository subjectRepository) {
        this.subjectRepository  = subjectRepository;
    }


    public List<CreateSubjectResponseDto> getAllsubject() {
        List<subject> allSubject = subjectRepository.findAll();
        if(allSubject.isEmpty()) {
            throw new ResourceNotFoundException("No Subject exists yet !");
        }
        return subjectRepository.findAll().stream()
                .map(this::EntitytoResponse)
                .toList();

    }
    public CreateSubjectResponseDto EntitytoResponse(subject s) {
        CreateSubjectResponseDto c = new CreateSubjectResponseDto();
        c.setCode(s.getCode());
        c.setName(s.getName());
        return c;
    }
}
