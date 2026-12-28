package com.labledger.service;

import com.labledger.dto.CreateUserRequestDto;
import com.labledger.dto.CreateUserResponseDto;
import com.labledger.entity.users;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.repository.UserRespository;
import jakarta.transaction.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

@Service
public class UserService {
    private UserRespository userRespository;
    private PasswordEncoder passwordEncoder;
    UserService(UserRespository userRespository,
                PasswordEncoder passwordEncoder) {
        this.userRespository  = userRespository;
        this.passwordEncoder = passwordEncoder;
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
