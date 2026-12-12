package com.labledger.service;

import com.labledger.dto.CreateLabRequestDto;
import com.labledger.dto.CreateLabResponseDto;
import com.labledger.dto.ProfessorLabResponseDto;
import com.labledger.entity.Lab;
import com.labledger.entity.LabAssistant;
import com.labledger.entity.Professor;
import com.labledger.entity.ProfessorLab;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.exception.UserNotFoundException;
import com.labledger.repository.LabAssistantRepository;
import com.labledger.repository.LabRespository;
import com.labledger.repository.ProfessorLabRepository;
import com.labledger.repository.ProfessorRepository;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class LabService {
    private LabRespository labRespository;
    private LabAssistantService labAssistantService;
    private LabAssistantRepository labAssistantRepository;
    private ProfessorRepository professorRepository;
    private ProfessorLabRepository professorLabRepository;

    LabService(LabRespository labRespository, LabAssistantService labAssistantService
            , LabAssistantRepository labAssistantRepository, ProfessorRepository professorRepository
            , ProfessorLabRepository professorLabRepository) {
        this.labRespository = labRespository;
        this.labAssistantService = labAssistantService;
        this.labAssistantRepository = labAssistantRepository;
        this.professorRepository = professorRepository;
        this.professorLabRepository = professorLabRepository;
    }

    @Transactional
    public CreateLabResponseDto createALab(CreateLabRequestDto request) {

        // Check duplicate lab name
        if (labRespository.existsByName(request.getName())) {
            throw new DuplicateResourceException(
                    "Lab exists, try another name"
            );
        }

        // Check whether an assistant is available
        LabAssistant assistant =
                labAssistantService.getAssistantWhoisNotAssigned();

        if (assistant == null) {

            if (labAssistantRepository.count() == 0) {
                throw new UserNotFoundException(
                        "No LabAssistant present, unable to assign the Lab"
                );
            }

            throw new ResourceNotFoundException(
                    "No unassigned LabAssistant available"
            );
        }

        // Create Lab
        Lab lab = new Lab();
        lab.setName(request.getName());
        lab.setAssistant(assistant);

        // Update assistant assignment status
        assistant.setIsassigned(true);

        // Persist changes
        Lab savedLab = labRespository.save(lab);

        // Convert entity into response DTO
        return EntityToResponse(savedLab);
    }

    public CreateLabResponseDto EntityToResponse(Lab lab) {

        CreateLabResponseDto dto = new CreateLabResponseDto();

        dto.setName(lab.getName());
        dto.setAssistant_Name(lab.getAssistant().getName());
        dto.setStaff_id(lab.getAssistant().getStaffId());

        return dto;
    }

    @Transactional
    List<CreateLabResponseDto> getAlllabs() {
        List<Lab> allLabs = labRespository.findAll();
        if (allLabs.isEmpty()) {
            throw new ResourceNotFoundException("No Labs exists");
        }
        return labRespository.findAll().stream()
                .map(this::EntityToResponse)
                .toList();
    }

    public List<CreateLabResponseDto> getAllLabs() {

        return labRespository.findAll()
                .stream()
                .map(this::EntityToResponse)
                .toList();
    }

    @Transactional
    public void deleteLab(String name) {

        Lab lab = labRespository.findByName(name)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Lab not found")
                );

        LabAssistant assistant = lab.getAssistant();

        if (assistant != null) {
            assistant.setIsassigned(false);
        }

        labRespository.delete(lab);
    }

    @Transactional
    public CreateLabResponseDto changeAssistant(String labName,
                                                String staff_id) {

        Lab lab = labRespository.findByName(labName)
                .orElseThrow(() -> new ResourceNotFoundException("Lab not found"));

        LabAssistant newAssistant = labAssistantRepository.findBystaffId(staff_id);
        if (newAssistant == null) {
            throw new ResourceNotFoundException("Enter valid Staff id");
        }

        LabAssistant labAssistant = lab.getAssistant(); // assigned assistant
        if (labAssistant != null) {
            labAssistant.setIsassigned(false);
        }

        lab.setAssistant(newAssistant);
        newAssistant.setIsassigned(true);

        return EntityToResponse(lab);
    }

    @Transactional
    public ProfessorLabResponseDto assignProfessor(String labName, String faculty_id) {

        Lab lab = labRespository.findByName(labName)
                .orElseThrow(() -> new ResourceNotFoundException("Lab not found"));

        Professor professor = professorRepository.findByFacultyId(faculty_id);
        if (professor == null) {
            throw new ResourceNotFoundException("Professor not found");
        }

        if (professorLabRepository.existsByProfessorIdAndLabId(professor.getId(), lab.getId())) {
            throw new DuplicateResourceException("Professor already assigned to this lab");
        }

        ProfessorLab assignment = new ProfessorLab();
        assignment.setProfessor(professor);
        assignment.setLab(lab);
        ProfessorLab saved = professorLabRepository.save(assignment);

        return EntityToResponse(saved);
    }

    @Transactional
    public void removeProfessor(String labName, String faculty_id) {

        Lab lab = labRespository.findByName(labName)
                .orElseThrow(() -> new ResourceNotFoundException("Lab not found"));

        Professor professor = professorRepository.findByFacultyId(faculty_id);
        if (professor == null) {
            throw new ResourceNotFoundException("Professor not found");
        }

        ProfessorLab assignment = professorLabRepository.findByProfessorIdAndLabId(professor.getId(), lab.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Professor assignment not found"));

        professorLabRepository.delete(assignment);
    }

    @Transactional
    public List<ProfessorLabResponseDto> getProfessors(String labName) {

        Lab lab = labRespository.findByName(labName)
                .orElseThrow(() -> new ResourceNotFoundException("Lab not found"));

        return professorLabRepository.findByLab(lab).stream()
                .map(this::EntityToResponse)
                .toList();
    }

    public ProfessorLabResponseDto EntityToResponse(ProfessorLab assignment) {
        ProfessorLabResponseDto dto = new ProfessorLabResponseDto();
        dto.setProfessorId(assignment.getProfessor().getId());
        dto.setProfessorName(assignment.getProfessor().getName());
        dto.setFacultyId(assignment.getProfessor().getFacultyId());
        return dto;
    }
}