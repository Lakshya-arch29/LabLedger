package com.labledger.service;

import com.labledger.dto.CreateStudentRequestDto;
import com.labledger.dto.CreateStudentResponseDto;
import com.labledger.entity.RoleEnum;
import com.labledger.entity.Batch;
import com.labledger.entity.student;
import com.labledger.entity.users;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.repository.BatchRepository;
import com.labledger.repository.StudentRepository;
import com.labledger.repository.UserRespository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StudentService {

    private final UserRespository userRespository;
    private final StudentRepository studentRepository;
    private final BatchRepository batchRepository;
    private final BatchAllocator batchAllocator;

    StudentService(UserRespository userRespository,
                   StudentRepository studentRepository,
                   BatchRepository batchRepository,
                   BatchAllocator batchAllocator) {
        this.userRespository = userRespository;
        this.studentRepository = studentRepository;
        this.batchRepository = batchRepository;
        this.batchAllocator = batchAllocator;
    }

    @Transactional
    public CreateStudentResponseDto createStudent(CreateStudentRequestDto dto) {
        users user = userRespository.findByUsername(dto.getUsername())
                .orElseThrow(() -> new IllegalArgumentException("No account with that username"));

        if (user.getRole() != RoleEnum.STUDENT) {
            throw new IllegalArgumentException("That account is not a student account");
        }
        if (studentRepository.existsByUserId(user.getId())) {
            throw new IllegalStateException("This account already has a student profile");
        }

        long serial = studentRepository.count() + 1;                     // roll number
        String batchName = batchAllocator.batchNameFor((int) serial);
        Batch b = batchRepository.findByName(batchName)
                .orElseThrow(() -> new IllegalStateException("Batch missing: " + batchName));

        student s = new student();
        s.setUser(user);
        s.setRollNo(String.valueOf(serial));
        s.setName(dto.getName());
        s.setBatch(b);
        student saved = studentRepository.save(s);

        return EntityToResponse(saved);
    }

    public CreateStudentResponseDto EntityToResponse(student s) {
        CreateStudentResponseDto dtoResponse = new CreateStudentResponseDto();
        dtoResponse.setName(s.getName());
        dtoResponse.setRollNo(s.getRollNo());
        dtoResponse.setBatchName(s.getBatch().getName());
        dtoResponse.setUsername(s.getUser().getUsername());
        return dtoResponse;
    }
    @Transactional(readOnly = true)
    public List<CreateStudentResponseDto> getAllStudents() {
        return studentRepository.findAllWithDetails().stream()
                .map(this::EntityToResponse)
                .toList();
    }

    @Transactional(readOnly = true)

    public CreateStudentResponseDto getStudentByRollNo(String rollNo) {
        student s = studentRepository.findByRollNoWithDetails(rollNo)
                .orElseThrow(() -> new ResourceNotFoundException("Student with Roll No. :  "+rollNo+" "+
                        "does not exists"));
        return EntityToResponse(s);
    }
}