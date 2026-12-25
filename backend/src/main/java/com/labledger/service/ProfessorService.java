package com.labledger.service;

import com.labledger.dto.CreateProfessorRequestDto;
import com.labledger.dto.CreateProfessorResponseDto;
import com.labledger.dto.ProfessorExperimentStatusDto;
import com.labledger.dto.ProfessorSubjectResponseDto;
import com.labledger.entity.*;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.repository.LabSessionRepository;
import com.labledger.repository.MarksRepository;
import com.labledger.repository.ProfessorRepository;
import com.labledger.repository.ProfessorSubjectRepository;
import com.labledger.repository.UserRespository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ProfessorService {
    private final ProfessorRepository professorRepository;
    private final UserService userService;
    private final UserRespository userRespository;
    private final ProfessorSubjectRepository professorSubjectRepository;
    private final LabSessionRepository labSessionRepository;
    private final MarksRepository marksRepository;
    private final ExperimentService experimentService;

    ProfessorService(ProfessorRepository professorRepository,
                     UserService userService,
                     UserRespository userRespository,
                     ProfessorSubjectRepository professorSubjectRepository,
                     LabSessionRepository labSessionRepository,
                     MarksRepository marksRepository,
                     ExperimentService experimentService) {
        this.professorRepository = professorRepository;
        this.userService = userService;
        this.userRespository = userRespository;
        this.professorSubjectRepository = professorSubjectRepository;
        this.labSessionRepository = labSessionRepository;
        this.marksRepository = marksRepository;
        this.experimentService = experimentService;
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

    @Transactional(readOnly = true)
    public List<ProfessorSubjectResponseDto> getAssignedSubjects(String username) {
        Professor professor = findProfessorByUsernameOrThrow(username);
        return professorSubjectRepository.findAllByProfessorIdWithDetails(professor.getId())
                .stream()
                .map(ps -> new ProfessorSubjectResponseDto(
                        ps.getId(),
                        ps.getProfessor().getId(),
                        ps.getProfessor().getName(),
                        ps.getProfessor().getFacultyId(),
                        ps.getSubject().getId(),
                        ps.getSubject().getCode(),
                        ps.getSubject().getName()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProfessorExperimentStatusDto> getExperimentStatusForSubject(String username, String subjectName) {
        Professor professor = findProfessorByUsernameOrThrow(username);
        subject subj = experimentService.resolveSubjectByNameWithCodeFallback(subjectName);

        ProfessorSubject professorSubject = professorSubjectRepository
                .findByProfessorIdAndSubjectId(professor.getId(), subj.getId())
                .orElseThrow(() -> new AccessDeniedException(
                        "Professor is not assigned to subject: " + subj.getName()
                ));

        List<Experiment> experiments = labSessionRepository
                .findDistinctExperimentsByProfessorSubjectId(professorSubject.getId());
        if (experiments.isEmpty()) {
            return List.of();
        }

        List<Long> batchIds = labSessionRepository.findDistinctBatchIdsByProfessorSubjectId(professorSubject.getId());

        Map<Long, Long> gradedCounts = new HashMap<>();
        if (!batchIds.isEmpty()) {
            for (Object[] row : marksRepository.countMarksByExperimentForSubjectAndBatches(subj.getId(), batchIds)) {
                Long experimentId = (Long) row[0];
                Long count = (Long) row[1];
                gradedCounts.put(experimentId, count);
            }
        }

        return experiments.stream()
                .map(exp -> {
                    long count = gradedCounts.getOrDefault(exp.getId(), 0L);
                    return ProfessorExperimentStatusDto.builder()
                            .id(exp.getId())
                            .subjectId(subj.getId())
                            .subjectCode(subj.getCode())
                            .subjectName(subj.getName())
                            .expNo(exp.getExpNo())
                            .title(exp.getTitle())
                            .maxMarks(exp.getMaxMarks())
                            .version(exp.getVersion())
                            .status(count > 0 ? "DONE" : "REMAINING")
                            .gradedCount(count)
                            .build();
                })
                .toList();
    }

    private Professor findProfessorByUsernameOrThrow(String username) {
        users user = userRespository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
        return professorRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Professor profile not found for user: " + username));
    }
}
