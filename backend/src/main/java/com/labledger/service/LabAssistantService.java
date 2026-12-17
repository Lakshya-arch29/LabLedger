package com.labledger.service;

import com.labledger.dto.CreateLabAssistantRequestDto;
import com.labledger.dto.CreateLabAssistantResponseDto;
import com.labledger.entity.RoleEnum;
import com.labledger.entity.LabAssistant;
import com.labledger.entity.users;
import com.labledger.repository.LabAssistantRepository;
import com.labledger.repository.UserRespository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class LabAssistantService {

    private final UserRespository userRespository;
    private final LabAssistantRepository labAssistantRepository;

    LabAssistantService(UserRespository userRespository,
                        LabAssistantRepository labAssistantRepository) {
        this.userRespository = userRespository;
        this.labAssistantRepository = labAssistantRepository;
    }

    @Transactional
    public CreateLabAssistantResponseDto createLabAssistant(
            CreateLabAssistantRequestDto dto) {

        users user = userRespository.findByUsername(dto.getUsername())
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (user.getRole() != RoleEnum.LAB_ASSISTANT) {
            throw new IllegalArgumentException("That account is not a lab assistant account");
        }
        if (labAssistantRepository.existsByUserId(user.getId())) {
            throw new IllegalStateException("This account already has a lab assistant profile");
        }

        LabAssistant labAssistant = labAssistantRepository.save(
                MaptoEntity(dto, user)
        );

        return EntitytoResponse(labAssistant, user);
    }

    public LabAssistant MaptoEntity(CreateLabAssistantRequestDto
                                             createLabAssistantRequestDto, users u) {
        LabAssistant la = new LabAssistant();
        la.setUser(u);
        la.setStaffId(createLabAssistantRequestDto.getStaffId());
        la.setName(createLabAssistantRequestDto.getName());
        return la;
    }

    public CreateLabAssistantResponseDto EntitytoResponse(LabAssistant labAssistant, users u) {

        CreateLabAssistantResponseDto createLabAssistantResponseDto =
                new CreateLabAssistantResponseDto();
        createLabAssistantResponseDto.setName(labAssistant.getName());
        createLabAssistantResponseDto.setStaffId(labAssistant.getStaffId());
        createLabAssistantResponseDto.setUsername(u.getUsername());
        createLabAssistantResponseDto.setMessage("Lab assistant created successfully");
        return createLabAssistantResponseDto;
    }

    @Transactional(readOnly = true)
    public List<CreateLabAssistantResponseDto> getAllLabAssistants() {
        return labAssistantRepository.findAllWithDetails().stream()
                .map(this::EntityToResponse)
                .toList();
    }

    public CreateLabAssistantResponseDto EntityToResponse(LabAssistant labAssistant) {
        CreateLabAssistantResponseDto dto = new CreateLabAssistantResponseDto();
        dto.setName(labAssistant.getName());
        dto.setStaffId(labAssistant.getStaffId());
        dto.setUsername(labAssistant.getUser().getUsername());
        dto.setMessage("Lab assistant fetched");
        return dto;
    }
    public LabAssistant getAssistantWhoisNotAssigned() {

        List<LabAssistant> allAssistants = labAssistantRepository.findAll();

        for (LabAssistant assistant : allAssistants) {

            if (!Boolean.TRUE.equals(assistant.getIsassigned())) {
                return assistant;
            }
        }

        return null;
    }
}
