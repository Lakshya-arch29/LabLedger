package com.labledger.service;

import com.labledger.dto.CreateUserRequestDto;
import com.labledger.dto.CreateUserResponseDto;
import com.labledger.entity.users;
import com.labledger.repository.UserRespository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
public class UserService {
    private UserRespository userRespository;
    UserService(UserRespository userRespository)  {
        this.userRespository = userRespository;
    }

    public CreateUserResponseDto createNewUser(CreateUserRequestDto dto) {
        users saved = userRespository.save(maptoEntity(dto));
        return EntitytoResponse(saved);
    }

    public CreateUserResponseDto EntitytoResponse(users u) {
        CreateUserResponseDto response = new CreateUserResponseDto();
        response.setLoginId(u.getLoginId());
        response.setCreatedAt(u.getCreatedAt());    // filled by @PrePersist during save()
        response.setRole(u.getRole());
        response.setPasswordHash(u.getPasswordHash());
        return response;
    }

    public users maptoEntity(CreateUserRequestDto createUserRequestDto) {
        users u = new users();
        u.setActive(true);
       u.setLoginId(createUserRequestDto.getLoginId());
       u.setPasswordHash(createUserRequestDto.getLoginId());
       u.setRole(createUserRequestDto.getRole());

          return u;
    }
public List<users> GetallUsers() {
        List<users> u = userRespository.findAll();
        return u;

}
}
