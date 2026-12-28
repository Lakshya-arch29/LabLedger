package com.labledger.service;

import com.labledger.dto.CreateUserRequestDto;
import com.labledger.dto.CreateUserResponseDto;
import com.labledger.dto.UserDirectoryEntryDto;
import com.labledger.entity.Lab;
import com.labledger.entity.LabAssistant;
import com.labledger.entity.Professor;
import com.labledger.entity.ProfessorSubject;
import com.labledger.entity.RoleEnum;
import com.labledger.entity.student;
import com.labledger.entity.users;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.repository.LabAssistantRepository;
import com.labledger.repository.LabRespository;
import com.labledger.repository.ProfessorRepository;
import com.labledger.repository.ProfessorSubjectRepository;
import com.labledger.repository.StudentRepository;
import com.labledger.repository.UserRespository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Optional;

@Service
public class UserService {
    private final UserRespository userRespository;
    private final PasswordEncoder passwordEncoder;
    private final ProfessorRepository professorRepository;
    private final ProfessorSubjectRepository professorSubjectRepository;
    private final LabAssistantRepository labAssistantRepository;
    private final LabRespository labRespository;
    private final StudentRepository studentRepository;

    UserService(UserRespository userRespository,
                PasswordEncoder passwordEncoder,
                ProfessorRepository professorRepository,
                ProfessorSubjectRepository professorSubjectRepository,
                LabAssistantRepository labAssistantRepository,
                LabRespository labRespository,
                StudentRepository studentRepository) {
        this.userRespository = userRespository;
        this.passwordEncoder = passwordEncoder;
        this.professorRepository = professorRepository;
        this.professorSubjectRepository = professorSubjectRepository;
        this.labAssistantRepository = labAssistantRepository;
        this.labRespository = labRespository;
        this.studentRepository = studentRepository;
    }

    public CreateUserResponseDto createNewUser(CreateUserRequestDto dto) {
        if (userRespository.existsByUsername(dto.getUsername())) {
            throw new DuplicateResourceException("User Already exists");
        }
        String normalizedEmail = dto.getEmail().trim().toLowerCase();
        if (userRespository.existsByEmail(normalizedEmail)) {
            throw new DuplicateResourceException("Email Already exists");
        }

        users saved = userRespository.save(maptoEntity(dto));

        return EntitytoResponse(saved);
    }

    public CreateUserResponseDto EntitytoResponse(users u) {
        CreateUserResponseDto response = new CreateUserResponseDto();
        response.setUsername(u.getUsername());
        response.setEmail(u.getEmail());
        response.setDob(u.getDob());
        response.setCreatedAt(u.getCreatedAt());    // filled by @PrePersist during save()
        response.setRole(u.getRole());
       response.setMessage("user Created : " +
               "Note : Password is same as assigned Username , please change it later ");
        return response;
    }

    public users maptoEntity(CreateUserRequestDto createUserRequestDto) {
        users u = new users();
        u.setActive(true);
       u.setUsername(createUserRequestDto.getUsername());
       u.setEmail(createUserRequestDto.getEmail().trim().toLowerCase());
       u.setDob(createUserRequestDto.getDob());
       u.setPasswordHash(passwordEncoder.encode(createUserRequestDto.getUsername()));
       u.setRole(createUserRequestDto.getRole());

          return u;
    }
public List<users> GetallActiveUsers() {
    List<users> activeUsers = userRespository.findAll()
            .stream()
            .filter(user -> user.isActive())
            .toList();
if(activeUsers.isEmpty()) {
    throw new ResourceNotFoundException("Not active users yet");
}
        return activeUsers;

}
    public Optional<Boolean> getStatusbyId(Long id) {
        return userRespository.findById(id)
                .map(users::isActive);
    }
    @Transactional
    public String changeDefaultPassword(String username, String oldPassword, String newPassword) {
        if (oldPassword == null || oldPassword.isBlank()) {
            throw new IllegalArgumentException("Current password cannot be empty");
        }
        if (newPassword == null || newPassword.isBlank()) {
            throw new IllegalArgumentException("New password cannot be empty");
        }
        if (newPassword.length() < 8) {
            throw new IllegalArgumentException("New password must be at least 8 characters long");
        }

        users user = userRespository.findByUsername(username)
                .orElseThrow(() -> new NoSuchElementException("User does not exist"));

        if (!passwordEncoder.matches(oldPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is wrong");
        }
        if (passwordEncoder.matches(newPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("New password must be different from the current password");
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        // user.setDefaultPassword(false); // Uncomment if  track default password status
        userRespository.save(user);

        return "Password changed successfully!";
    }

    public Optional<CreateUserResponseDto> getUserById(Long id) {
        Optional<users> u = userRespository.findById(id);
               return Optional.ofNullable(EntitytoResponse(u.get()));
    }
    public Long getUserIdByUsername(String username) {
        Optional<users> u = userRespository.findByUsername(username);
        return u.get().getId();
    }

    @Transactional
    public CreateUserResponseDto updateEmail(String username, String newEmail, Long version) {
        users user = userRespository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        OptimisticLockValidator.assertVersionMatches("User " + username, version, user.getVersion());

        String normalizedEmail = newEmail.trim().toLowerCase();
        if (normalizedEmail.equalsIgnoreCase(user.getEmail())) {
            CreateUserResponseDto unchanged = EntitytoResponse(user);
            unchanged.setMessage("Email unchanged");
            return unchanged;
        }
        if (userRespository.existsByEmail(normalizedEmail)) {
            throw new DuplicateResourceException("Email Already exists");
        }

        user.setEmail(normalizedEmail);
        users saved = userRespository.save(user);
        CreateUserResponseDto response = EntitytoResponse(saved);
        response.setMessage("Email updated successfully");
        return response;
    }

    @Transactional(readOnly = true)
    public List<UserDirectoryEntryDto> getUserDirectory(RoleEnum roleFilter) {
        List<users> allUsers = userRespository.findAll().stream()
                .filter(users::isActive)
                .filter(u -> roleFilter == null || u.getRole() == roleFilter)
                .toList();

        Map<Long, Professor> profByUserId = new HashMap<>();
        for (Professor p : professorRepository.findAllWithDetails()) {
            profByUserId.put(p.getUser().getId(), p);
        }

        Map<Long, List<String>> subjectsByProfId = new HashMap<>();
        for (ProfessorSubject ps : professorSubjectRepository.findAllWithDetails()) {
            List<String> list = subjectsByProfId.computeIfAbsent(ps.getProfessor().getId(), k -> new ArrayList<>());
            String code = ps.getSubject().getCode();
            if (!list.contains(code)) {
                list.add(code);
            }
        }

        Map<Long, LabAssistant> assistantByUserId = new HashMap<>();
        for (LabAssistant la : labAssistantRepository.findAllWithDetails()) {
            assistantByUserId.put(la.getUser().getId(), la);
        }

        Map<Long, List<String>> labsByAssistantId = new HashMap<>();
        for (Lab lab : labRespository.findAllWithAssistant()) {
            labsByAssistantId.computeIfAbsent(lab.getAssistant().getId(), k -> new ArrayList<>())
                    .add(lab.getName());
        }

        Map<Long, student> studentByUserId = new HashMap<>();
        for (student s : studentRepository.findAllWithDetails()) {
            studentByUserId.put(s.getUser().getId(), s);
        }

        List<UserDirectoryEntryDto> result = new ArrayList<>(allUsers.size());
        for (users u : allUsers) {
            UserDirectoryEntryDto.UserDirectoryEntryDtoBuilder b = UserDirectoryEntryDto.builder()
                    .username(u.getUsername())
                    .email(u.getEmail())
                    .role(u.getRole())
                    .active(u.isActive())
                    .version(u.getVersion());

            switch (u.getRole()) {
                case PROFESSOR -> {
                    Professor p = profByUserId.get(u.getId());
                    b.name(p != null ? p.getName() : null)
                            .identifier(p != null ? p.getFacultyId() : null)
                            .assigned(p != null ? subjectsByProfId.getOrDefault(p.getId(), List.of()) : List.of());
                }
                case LAB_ASSISTANT -> {
                    LabAssistant la = assistantByUserId.get(u.getId());
                    b.name(la != null ? la.getName() : null)
                            .identifier(la != null ? la.getStaffId() : null)
                            .assigned(la != null ? labsByAssistantId.getOrDefault(la.getId(), List.of()) : List.of());
                }
                case STUDENT -> {
                    student s = studentByUserId.get(u.getId());
                    b.name(s != null ? s.getName() : null)
                            .identifier(s != null ? s.getRollNo() : null)
                            .assigned(s != null && s.getBatch() != null ? List.of(s.getBatch().getName()) : List.of());
                }
                case HOD -> b.name("Head of Department")
                        .identifier(null)
                        .assigned(List.of());
            }

            result.add(b.build());
        }

        result.sort(Comparator
                .comparingInt((UserDirectoryEntryDto d) -> switch (d.getRole()) {
                    case HOD -> 0;
                    case PROFESSOR -> 1;
                    case LAB_ASSISTANT -> 2;
                    case STUDENT -> 3;
                })
                .thenComparing(UserDirectoryEntryDto::getUsername, String.CASE_INSENSITIVE_ORDER));

        return result;
    }

    @Transactional
    public String disableAuser(String username, String password) {
        Optional<users> userOpt = userRespository.findByUsername(username);
        if (userOpt.isEmpty()) {
            return "User Does not Exists";
        }
        users user = userOpt.get();
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            return "Password does not match";
        }
        user.setActive(false);
        userRespository.save(user);
        return "User is now InActive";
    }
}
