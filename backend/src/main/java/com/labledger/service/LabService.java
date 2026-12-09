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
    private LabRespository labRespository;
    private LabAssistantService labAssistantService;
    private LabAssistantRepository labAssistantRepository;

    LabService(LabRespository labRespository, LabAssistantService labAssistantService
            , LabAssistantRepository labAssistantRepository) {
        this.labRespository = labRespository;
        this.labAssistantService = labAssistantService;
        this.labAssistantRepository = labAssistantRepository;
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
        if(allLabs.isEmpty()) {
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
}