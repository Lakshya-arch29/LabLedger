package com.labledger.controller;

import com.labledger.dto.CreateUserRequestDto;
import com.labledger.dto.CreateUserResponseDto;
import com.labledger.entity.users;
import com.labledger.repository.UserRespository;
import com.labledger.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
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
    @PreAuthorize("hasRole('HOD')")
    ResponseEntity<?> createUser(@Valid @RequestBody CreateUserRequestDto createuserRequestDto) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(userService.createNewUser(createuserRequestDto));
    }

    @GetMapping
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<?> getAllActiveUsers() {


        return ResponseEntity.ok(userService.GetallActiveUsers());
    }

    @GetMapping("/{id}/active")
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<Boolean> getStatusbyId(@PathVariable Long id) {

        Optional<Boolean> status = userService.getStatusbyId(id); // null means no
        // user exists and true and false have their meanining ofc

        if (status.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(status.get());
    }
    @PatchMapping("/{username}/{oldPassword}/{newPassword}")
    @PreAuthorize("hasRole('HOD') or #username == authentication.name")
    String changeDefaultPassword(@PathVariable String username,
                                 @PathVariable String oldPassword,
                                 @PathVariable String newPassword) {
        return userService.changeDefaultPassword(username, oldPassword, newPassword);
    }
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<CreateUserResponseDto> getUserById(@PathVariable Long id) {

        Optional<CreateUserResponseDto> createUserResponseDto = userService.getUserById(id);

        if (createUserResponseDto.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(createUserResponseDto.get());
    }
    @PatchMapping("/{username}/{password}")
    @PreAuthorize("hasRole('HOD')")
    public String InactiveAUser(@PathVariable String username,@PathVariable String password) {
        return userService.disableAuser(username,password);
    }

}
