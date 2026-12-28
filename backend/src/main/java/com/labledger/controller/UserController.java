package com.labledger.controller;

import com.labledger.dto.ChangePasswordRequestDto;
import com.labledger.dto.CreateUserRequestDto;
import com.labledger.dto.CreateUserResponseDto;
import com.labledger.dto.DisableUserRequestDto;
import com.labledger.dto.UpdateUserEmailRequestDto;
import com.labledger.dto.UserDirectoryEntryDto;
import com.labledger.entity.RoleEnum;
import com.labledger.repository.UserRespository;
import com.labledger.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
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

    @GetMapping("/directory")
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<List<UserDirectoryEntryDto>> getUserDirectory(
            @RequestParam(value = "role", required = false) RoleEnum role) {
        return ResponseEntity.ok(userService.getUserDirectory(role));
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
    @PatchMapping("/{username}/password")
    @PreAuthorize("hasRole('HOD') or #username == authentication.name")
    public ResponseEntity<Map<String, String>> changeDefaultPassword(
            @PathVariable String username,
            @Valid @RequestBody ChangePasswordRequestDto request) {
        String message = userService.changeDefaultPassword(
                username, request.getOldPassword(), request.getNewPassword());
        return ResponseEntity.ok(Map.of("message", message));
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
    @PatchMapping("/{username}/email")
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<CreateUserResponseDto> updateEmail(
            @PathVariable String username,
            @Valid @RequestBody UpdateUserEmailRequestDto request) {
        return ResponseEntity.ok(userService.updateEmail(username, request.getEmail(), request.getVersion()));
    }

    @PatchMapping("/{username}/deactivate")
    @PreAuthorize("hasRole('HOD')")
    public ResponseEntity<Map<String, String>> inactiveAUser(
            @PathVariable String username,
            @Valid @RequestBody DisableUserRequestDto request) {
        String message = userService.disableAuser(username, request.getPassword());
        return ResponseEntity.ok(Map.of("message", message));
    }

}
