package com.labledger.service;

import com.labledger.dto.CreateUserRequestDto;
import com.labledger.dto.CreateUserResponseDto;
import com.labledger.entity.users;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.repository.UserRespository;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

@Service
public class UserService {
    private UserRespository userRespository;
    UserService(UserRespository userRespository)  {
        this.userRespository = userRespository;
    }

    public CreateUserResponseDto createNewUser(CreateUserRequestDto dto) {
        if (userRespository.existsByUsername(dto.getUsername())) {
            throw new DuplicateResourceException("User Already exists");
            // we get object of the  DuplicateResourceException then in genericexceptionhandler
            // the system looks for method which handles this type of exception
            // generally by annotation Exceptionhandling(class type) and it calls that method
            // methods finished here otherwise
        }

        users saved = userRespository.save(maptoEntity(dto));

        return EntitytoResponse(saved);
    }

    public CreateUserResponseDto EntitytoResponse(users u) {
        CreateUserResponseDto response = new CreateUserResponseDto();
        response.setUsername(u.getUsername());
        response.setCreatedAt(u.getCreatedAt());    // filled by @PrePersist during save()
        response.setRole(u.getRole());
       response.setMessage("user Created : " +
               "Note : Passoword is same as assigend Username , please change it later ");
        return response;
    }

    public users maptoEntity(CreateUserRequestDto createUserRequestDto) {
        users u = new users();
        u.setActive(true);
       u.setUsername(createUserRequestDto.getUsername());
       u.setPasswordHash(createUserRequestDto.getUsername());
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
    public String changeDefaultPassword(String loginId, String oldPassword, String newPassword) {
        users user = userRespository.findByLoginId(loginId)
                .orElseThrow(() -> new NoSuchElementException("User does not exist"));

        if (!user.getPasswordHash().equals(oldPassword)) {
            throw new IllegalArgumentException("Current password is wrong");
        }
        if (newPassword == null || newPassword.isBlank()) {
            throw new IllegalArgumentException("New password cannot be empty");
        }
        user.setPasswordHash(newPassword);
        return "Password Changed Succesfull !";
    }
    public Optional<CreateUserResponseDto> getUserById(Long id) {
        Optional<users> u = userRespository.findById(id);
               return Optional.ofNullable(EntitytoResponse(u.get()));
    }
    public Long getUserIdByLoginId(String LoginId) {
        Optional<users> u = userRespository.findByLoginId(LoginId);
        return u.get().getId();
    }

    public String disableAuser(String loginId, String password) {
        boolean exists = userRespository.existsByLoginId(loginId);
        if(exists) {
            Optional<users> u = userRespository.findByLoginId(loginId);
            if(!u.get().getPasswordHash().equals(password)) {
                return "Password does not match";
            }
            else {
                u.get().setActive(false);
                return "User is now InActive";
            }
        }
        return "User Does not Exists";

    }
}
