package com.labledger.security;

import com.labledger.dto.CreateLabSessionRequestDto;
import com.labledger.dto.UpdateLabSessionRequestDto;
import com.labledger.entity.CustomUserDetail;
import com.labledger.entity.Lab;
import com.labledger.entity.LabAssistant;
import com.labledger.entity.LabSession;
import com.labledger.entity.Professor;
import com.labledger.entity.ProfessorLab;
import com.labledger.entity.RoleEnum;
import com.labledger.entity.users;
import com.labledger.repository.LabAssistantRepository;
import com.labledger.repository.LabRespository;
import com.labledger.repository.LabSessionRepository;
import com.labledger.repository.ProfessorLabRepository;
import com.labledger.repository.ProfessorRepository;
import com.labledger.repository.StudentRepository;
import com.labledger.repository.UserRespository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Component("authz")
@Transactional(readOnly = true)
public class AuthorizationService {

    private final UserRespository userRespository;
    private final StudentRepository studentRepository;
    private final LabAssistantRepository labAssistantRepository;
    private final LabRespository labRespository;
    private final LabSessionRepository labSessionRepository;
    private final ProfessorRepository professorRepository;
    private final ProfessorLabRepository professorLabRepository;

    public AuthorizationService(UserRespository userRespository,
                                StudentRepository studentRepository,
                                LabAssistantRepository labAssistantRepository,
                                LabRespository labRespository,
                                LabSessionRepository labSessionRepository,
                                ProfessorRepository professorRepository,
                                ProfessorLabRepository professorLabRepository) {
        this.userRespository = userRespository;
        this.studentRepository = studentRepository;
        this.labAssistantRepository = labAssistantRepository;
        this.labRespository = labRespository;
        this.labSessionRepository = labSessionRepository;
        this.professorRepository = professorRepository;
        this.professorLabRepository = professorLabRepository;
    }

    public boolean isLabAssistant(Authentication authentication) {
        return authentication != null
                && authentication.getAuthorities().stream()
                .anyMatch(a -> ("ROLE_" + RoleEnum.LAB_ASSISTANT.name()).equals(a.getAuthority()));
    }

    public boolean isSelfStudent(String rollNo, Authentication authentication) {
        if (rollNo == null || rollNo.isBlank()) {
            return false;
        }
        Long userId = resolveUserId(authentication);
        if (userId == null) {
            return false;
        }
        return studentRepository.findByUserIdWithDetails(userId)
                .map(s -> s.getRollNo() != null && s.getRollNo().equalsIgnoreCase(rollNo.trim()))
                .orElse(false);
    }

    public boolean isCurrentAssistantStaffId(String staffId, Authentication authentication) {
        if (staffId == null || staffId.isBlank()) {
            return false;
        }
        return resolveAssistant(authentication)
                .map(la -> la.getStaffId() != null && la.getStaffId().equalsIgnoreCase(staffId.trim()))
                .orElse(false);
    }

    public Set<Long> getAssignedLabIds(Authentication authentication) {
        return resolveAssistant(authentication)
                .map(la -> labRespository.findAllByAssistantId(la.getId()).stream()
                        .map(Lab::getId)
                        .collect(Collectors.toSet()))
                .orElse(Set.of());
    }

    public Set<String> getAssignedLabNames(Authentication authentication) {
        return resolveAssistant(authentication)
                .map(la -> labRespository.findAllByAssistantId(la.getId()).stream()
                        .map(Lab::getName)
                        .collect(Collectors.toSet()))
                .orElse(Set.of());
    }

    public boolean isAssistantAssignedToLabId(Long labId, Authentication authentication) {
        if (labId == null) {
            return false;
        }
        Optional<LabAssistant> assistantOpt = resolveAssistant(authentication);
        if (assistantOpt.isEmpty()) {
            return false;
        }
        Long assistantId = assistantOpt.get().getId();
        return labRespository.findById(labId)
                .map(lab -> isLabOwnedByAssistant(lab, assistantId))
                .orElse(true); // Let service return 404 when labId does not exist
    }

    public boolean isAssistantAssignedToLabName(String labName, Authentication authentication) {
        if (labName == null || labName.isBlank()) {
            return false;
        }
        Optional<LabAssistant> assistantOpt = resolveAssistant(authentication);
        if (assistantOpt.isEmpty()) {
            return false;
        }
        Long assistantId = assistantOpt.get().getId();
        return labRespository.findByName(labName.trim())
                .map(lab -> isLabOwnedByAssistant(lab, assistantId))
                .orElse(true); // Let service return 404 when labName does not exist
    }

    public boolean isAssistantAssignedToSession(Long sessionId, Authentication authentication) {
        if (sessionId == null) {
            return false;
        }
        Optional<LabAssistant> assistantOpt = resolveAssistant(authentication);
        if (assistantOpt.isEmpty()) {
            return false;
        }
        Long assistantId = assistantOpt.get().getId();
        Optional<LabSession> sessionOpt = labSessionRepository.findByIdWithDetails(sessionId);
        if (sessionOpt.isEmpty()) {
            return true; // Let service return 404 when sessionId does not exist
        }
        Lab lab = sessionOpt.get().getProfessorLab().getLab();
        return isLabOwnedByAssistant(lab, assistantId);
    }

    public boolean canAssistantCreateSession(CreateLabSessionRequestDto dto, Authentication authentication) {
        if (dto == null) {
            return false;
        }
        return canAssistantAccessTargetLab(dto.getFaculty_id(), dto.getLabId(), dto.getLab_name(), authentication);
    }

    public boolean canAssistantUpdateSession(UpdateLabSessionRequestDto dto, Authentication authentication) {
        if (dto == null) {
            return false;
        }
        return canAssistantAccessTargetLab(dto.getFaculty_id(), dto.getLabId(), dto.getLab_name(), authentication);
    }

    private boolean canAssistantAccessTargetLab(String facultyId,
                                                Long labId,
                                                String labName,
                                                Authentication authentication) {
        Optional<LabAssistant> assistantOpt = resolveAssistant(authentication);
        if (assistantOpt.isEmpty()) {
            return false;
        }
        Long assistantId = assistantOpt.get().getId();

        if (labId != null) {
            return labRespository.findById(labId)
                    .map(lab -> isLabOwnedByAssistant(lab, assistantId))
                    .orElse(true);
        }
        if (labName != null && !labName.isBlank()) {
            return labRespository.findByName(labName.trim())
                    .map(lab -> isLabOwnedByAssistant(lab, assistantId))
                    .orElse(true);
        }
        if (facultyId == null || facultyId.isBlank()) {
            return false;
        }
        Professor professor = professorRepository.findByFacultyId(facultyId.trim());
        if (professor == null) {
            return true; // Let service return 404
        }
        List<ProfessorLab> assignments = professorLabRepository.findAllByProfessorIdWithDetails(professor.getId());
        if (assignments.size() != 1) {
            return true; // Let service throw 404/400 as appropriate
        }
        return isLabOwnedByAssistant(assignments.get(0).getLab(), assistantId);
    }

    private Optional<LabAssistant> resolveAssistant(Authentication authentication) {
        Long userId = resolveUserId(authentication);
        if (userId == null) {
            return Optional.empty();
        }
        return labAssistantRepository.findByUserId(userId);
    }

    private Long resolveUserId(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return null;
        }
        Object principal = authentication.getPrincipal();
        if (principal instanceof CustomUserDetail customUserDetail) {
            return customUserDetail.getUserId();
        }
        return userRespository.findByUsername(authentication.getName())
                .map(users::getId)
                .orElse(null);
    }

    private boolean isLabOwnedByAssistant(Lab lab, Long assistantId) {
        return lab != null
                && lab.getAssistant() != null
                && assistantId.equals(lab.getAssistant().getId());
    }
}
