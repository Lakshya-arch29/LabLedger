package com.labledger.service;

import com.labledger.dto.CreateProfessorRequestDto;
import com.labledger.dto.CreateProfessorResponseDto;
import com.labledger.entity.*;
import com.labledger.repository.ProfessorRepository;
import com.labledger.repository.UserRespository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class ProfessorService {
private ProfessorRepository professorRepository;
private UserService userService;
private UserRespository userRespository;
ProfessorService(ProfessorRepository professorRepository,
                 UserService userService,UserRespository userRespository) {
    this.professorRepository = professorRepository;
    this.userService = userService;
    this.userRespository = userRespository;
}

    public CreateProfessorResponseDto createProfessor(
            CreateProfessorRequestDto dto) {

        users user = userRespository.findByUsername(dto.getUsername())
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (professorRepository.existsByfacultyId(dto.getFacultyId())) {
            throw new IllegalStateException("Professor profile already exists");
        }

        Professor professor = professorRepository.save(
                MaptoEntity(dto, user)
        );

        return EntitytoResponse(professor, user);
    }
    public Professor MaptoEntity(CreateProfessorRequestDto
                                         createProfessorRequestDto,users u) {
    Professor p = new Professor();
p.setUser(u);
    p.setFacultyId(createProfessorRequestDto.getFacultyId());
    p.setName(createProfessorRequestDto.getName());
    return p;
    }
    public CreateProfessorResponseDto EntitytoResponse(Professor professor,users u) {

   CreateProfessorResponseDto createProfessorResponseDto =
           new CreateProfessorResponseDto();
   createProfessorResponseDto.setName(professor.getName());
   createProfessorResponseDto.setFacultyId(professor.getFacultyId());
   createProfessorResponseDto.setUsername(u.getUsername());
   createProfessorResponseDto.setMessage("Professor created succesfully");
   return createProfessorResponseDto;
    }

    @Transactional(readOnly = true)
    public List<CreateProfessorResponseDto> getAllProfessors() {
        return professorRepository.findAllWithDetails().stream()
                .map(this::EntityToResponse)
                .toList();
    }

    public CreateProfessorResponseDto EntityToResponse(Professor professor) {
        CreateProfessorResponseDto dto = new CreateProfessorResponseDto();
        dto.setName(professor.getName());
        dto.setFacultyId(professor.getFacultyId());
        dto.setUsername(professor.getUser().getUsername());
        dto.setMessage("Professor fetched");
        return dto;
    }
}
