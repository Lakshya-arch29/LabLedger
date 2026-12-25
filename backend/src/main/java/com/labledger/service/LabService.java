package com.labledger.service;

import com.labledger.dto.CreateLabRequestDto;
import com.labledger.dto.CreateLabResponseDto;
import com.labledger.entity.Lab;
import com.labledger.entity.LabAssistant;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.exception.UserNotFoundException;
import com.labledger.repository.LabAssistantRepository;
import com.labledger.repository.LabRespository;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class LabService {
    private final LabRespository labRespository;
    private final LabAssistantService labAssistantService;
    private final LabAssistantRepository labAssistantRepository;

    LabService(LabRespository labRespository,
               LabAssistantService labAssistantService,
               LabAssistantRepository labAssistantRepository) {
        this.labRespository = labRespository;
        this.labAssistantService = labAssistantService;
        this.labAssistantRepository = labAssistantRepository;
    }

    @Transactional
    public CreateLabResponseDto createALab(CreateLabRequestDto request) {
        if (labRespository.existsByName(request.getName())) {
            throw new DuplicateResourceException("Lab exists, try another name");
        }

        LabAssistant assistant = labAssistantService.getAssistantWhoisNotAssigned();

        if (assistant == null) {
            if (labAssistantRepository.count() == 0) {
                throw new UserNotFoundException("No LabAssistant present, unable to assign the Lab");
            }
            throw new ResourceNotFoundException("No unassigned LabAssistant available");
        }

        Lab lab = new Lab();
        lab.setName(request.getName());
        lab.setAssistant(assistant);

        assistant.setIsassigned(true);
        Lab savedLab = labRespository.save(lab);
        return EntityToResponse(savedLab);
    }

    public CreateLabResponseDto EntityToResponse(Lab lab) {
        CreateLabResponseDto dto = new CreateLabResponseDto();
        dto.setName(lab.getName());
        dto.setAssistant_Name(lab.getAssistant().getName());
        dto.setStaff_id(lab.getAssistant().getStaffId());
        dto.setVersion(lab.getVersion());
        return dto;
    }

    @Transactional
    List<CreateLabResponseDto> getAlllabs() {
        List<Lab> allLabs = labRespository.findAllWithAssistant();
        if (allLabs.isEmpty()) {
            throw new ResourceNotFoundException("No Labs exists");
        }
        return allLabs.stream()
                .map(this::EntityToResponse)
                .toList();
    }

    @Transactional
    public List<CreateLabResponseDto> getAllLabs() {
        return labRespository.findAllWithAssistant().stream()
                .map(this::EntityToResponse)
                .toList();
    }

    @Transactional
    public void deleteLab(String name) {
        Lab lab = labRespository.findByName(name)
                .orElseThrow(() -> new ResourceNotFoundException("Lab not found"));

        LabAssistant assistant = lab.getAssistant();
        if (assistant != null) {
            assistant.setIsassigned(false);
        }

        labRespository.delete(lab);
    }

    @Transactional
    public CreateLabResponseDto changeAssistant(String labName, String staff_id, Long version) {
        Lab lab = labRespository.findByName(labName)
                .orElseThrow(() -> new ResourceNotFoundException("Lab not found"));

        OptimisticLockValidator.assertVersionMatches("Lab " + labName, version, lab.getVersion());

        LabAssistant newAssistant = labAssistantRepository.findBystaffId(staff_id);
        if (newAssistant == null) {
            throw new ResourceNotFoundException("Enter valid Staff id");
        }

        LabAssistant labAssistant = lab.getAssistant();
        if (labAssistant != null) {
            labAssistant.setIsassigned(false);
        }

        lab.setAssistant(newAssistant);
        newAssistant.setIsassigned(true);

        return EntityToResponse(lab);
    }
}
