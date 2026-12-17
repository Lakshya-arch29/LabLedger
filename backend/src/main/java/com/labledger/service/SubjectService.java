package com.labledger.service;

import com.labledger.dto.CreateSubjectResponseDto;
import com.labledger.dto.ProfessorSubjectResponseDto;
import com.labledger.entity.Professor;
import com.labledger.entity.ProfessorSubject;
import com.labledger.entity.subject;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.InvalidRequestException;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.repository.ProfessorRepository;
import com.labledger.repository.ProfessorSubjectRepository;
import com.labledger.repository.SubjectRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SubjectService {
    private final SubjectRepository subjectRepository;
    private final ProfessorRepository professorRepository;
    private final ProfessorSubjectRepository professorSubjectRepository;

    SubjectService(SubjectRepository subjectRepository,
                   ProfessorRepository professorRepository,
                   ProfessorSubjectRepository professorSubjectRepository) {
        this.subjectRepository = subjectRepository;
        this.professorRepository = professorRepository;
        this.professorSubjectRepository = professorSubjectRepository;
    }

    public List<CreateSubjectResponseDto> getAllsubject() {
        List<subject> allSubject = subjectRepository.findAll();
        if (allSubject.isEmpty()) {
            throw new ResourceNotFoundException("No Subject exists yet !");
        }
        return allSubject.stream()
                .map(this::EntitytoResponse)
                .toList();
    }

    public CreateSubjectResponseDto EntitytoResponse(subject s) {
        CreateSubjectResponseDto c = new CreateSubjectResponseDto();
        c.setCode(s.getCode());
        c.setName(s.getName());
        return c;
    }

    @Transactional
    public ProfessorSubjectResponseDto assignProfessor(String subjectInput, String facultyId) {
        subject subj = resolveSubject(subjectInput);
        String normalizedFacultyId = facultyId.trim();
        Professor professor = professorRepository.findByFacultyId(normalizedFacultyId);
        if (professor == null) {
            throw new ResourceNotFoundException("Professor not found with faculty_id: " + normalizedFacultyId);
        }

        if (professorSubjectRepository.existsByProfessorIdAndSubjectId(professor.getId(), subj.getId())) {
            throw new DuplicateResourceException("Professor already assigned to this subject");
        }

        ProfessorSubject assignment = new ProfessorSubject();
        assignment.setProfessor(professor);
        assignment.setSubject(subj);
        ProfessorSubject saved = professorSubjectRepository.save(assignment);
        return toResponse(saved);
    }

    @Transactional
    public void removeProfessor(String subjectInput, String facultyId) {
        subject subj = resolveSubject(subjectInput);
        String normalizedFacultyId = facultyId.trim();
        Professor professor = professorRepository.findByFacultyId(normalizedFacultyId);
        if (professor == null) {
            throw new ResourceNotFoundException("Professor not found with faculty_id: " + normalizedFacultyId);
        }

        ProfessorSubject assignment = professorSubjectRepository
                .findByProfessorIdAndSubjectId(professor.getId(), subj.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Professor subject assignment not found"));

        professorSubjectRepository.delete(assignment);
    }

    @Transactional(readOnly = true)
    public List<ProfessorSubjectResponseDto> getProfessors(String subjectInput) {
        subject subj = resolveSubject(subjectInput);
        return professorSubjectRepository.findBySubjectIdWithDetails(subj.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    private subject resolveSubject(String subjectInput) {
        String normalized = subjectInput.trim();
        return subjectRepository.findByCodeIgnoreCase(normalized)
                .orElseGet(() -> {
                    List<subject> matches = subjectRepository.findAllByNameIgnoreCase(normalized);
                    if (matches.isEmpty()) {
                        throw new ResourceNotFoundException("Subject not found: " + normalized);
                    }
                    if (matches.size() > 1) {
                        throw new InvalidRequestException(
                                "Multiple subjects match name '" + normalized + "'; please specify subject code"
                        );
                    }
                    return matches.get(0);
                });
    }

    private ProfessorSubjectResponseDto toResponse(ProfessorSubject ps) {
        return new ProfessorSubjectResponseDto(
                ps.getId(),
                ps.getProfessor().getId(),
                ps.getProfessor().getName(),
                ps.getProfessor().getFacultyId(),
                ps.getSubject().getId(),
                ps.getSubject().getCode(),
                ps.getSubject().getName()
        );
    }
}
