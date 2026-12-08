package com.labledger.controller;

import com.labledger.dto.CreateUserRequestDto;
import com.labledger.dto.CreateUserResponseDto;
import com.labledger.entity.users;
import com.labledger.repository.UserRespository;
import com.labledger.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private UserService userService;
    private UserRespository userRespository;

    UserController(UserService userService, UserRespository userRespository) {
        this.userService = userService;
        this.userRespository = userRespository;
    }

    @PostMapping
    ResponseEntity<?> createUser(@RequestBody CreateUserRequestDto createuserRequestDto) {
        if (userRespository.existsByLoginId(createuserRequestDto.getLoginId())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Login id already taken");
        }
        CreateUserResponseDto response = userService.createNewUser(createuserRequestDto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping

    public ResponseEntity<?> getAllActiveUsers() {

        List<users> activeUsers = userService.GetallActiveUsers();

        if (activeUsers.isEmpty()) {
            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body("No active users found");
        }

        return ResponseEntity.ok(activeUsers);
    }

    @GetMapping("/{id}/active")
    public ResponseEntity<Boolean> getStatusbyId(@PathVariable Long id) {

        Optional<Boolean> status = userService.getStatusbyId(id); // null means no
        // user exists and true and false have their meanining ofc

        if (status.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(status.get());
    }
    @PatchMapping("/{loginId}/{oldPassword}/{newPassword}")
    String changeDefaultPassword(@PathVariable String loginId,
                                 @PathVariable String oldPassword,
                                 @PathVariable String newPassword) {
        return userService.changeDefaultPassword(loginId, oldPassword, newPassword);
    }
    @GetMapping("/{id}")
    public ResponseEntity<CreateUserResponseDto> getUserById(@PathVariable Long id) {

        Optional<CreateUserResponseDto> createUserResponseDto = userService.getUserById(id);

        if (createUserResponseDto.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(createUserResponseDto.get());
    }
    @PatchMapping("/{loginId}/{password}")
    public String InactiveAUser(@PathVariable String loginId,@PathVariable String password) {
        return userService.disableAuser(loginId,password);
    }

}
