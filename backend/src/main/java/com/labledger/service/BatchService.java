package com.labledger.service;


import com.labledger.dto.CreateProfessorResponseDto;
import com.labledger.dto.CreateStudentResponseDto;
import com.labledger.entity.Batch;
import com.labledger.entity.student;
import com.labledger.exception.UserNotFoundException;
import com.labledger.repository.BatchRepository;
import com.labledger.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class BatchService {
    BatchRepository batchRepository;
    StudentRepository studentRepository;
    BatchService(BatchRepository  batchRepository,StudentRepository studentRepository) {
        this.batchRepository = batchRepository;
        this.studentRepository = studentRepository;
    }

    @Transactional(readOnly = true)
    public List<Batch> getAllBatches() {
        Boolean  batchesExist = batchRepository.count()>0;
        if(!batchesExist) {
            throw new IllegalStateException("No batches registered yet");
        }
        List<Batch> b = batchRepository.findAll();
        return b;
    }

    @Transactional(readOnly = true)
    public List<CreateStudentResponseDto> BatchRoster(Long id) {
        List<student> allStudents = studentRepository.findByBatchIdWithDetails(id);
        if (allStudents.isEmpty()) {
          throw new UserNotFoundException("No Student registered in this Batch");
      }

      List<CreateStudentResponseDto> rosterList = new ArrayList<>();

      for (student s : allStudents) {
          CreateStudentResponseDto c = new CreateStudentResponseDto();

          c.setName(s.getName());
          c.setBatchName(s.getBatch().getName());
          c.setRollNo(s.getRollNo());

          rosterList.add(c);
      }

      return rosterList;

  }
}
