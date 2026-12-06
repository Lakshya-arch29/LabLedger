package com.labledger.controller;

import com.labledger.dto.CreateUserRequestDto;
import com.labledger.dto.CreateUserResponseDto;
import com.labledger.repository.UserRespository;
import com.labledger.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private UserService userService;
    private UserRespository userRespository;

    UserController(UserService userSerive,UserRespository userRespository) {
        this.userService = userSerive;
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
    ResponseEntity<?> getAllUsers() {
        if (userRespository.count() == 0) {
            ResponseEntity.status(HttpStatus.NOT_FOUND).body("No User entry yet");
        }
        return ResponseEntity.status(HttpStatus.OK).body(userService.GetallUsers());
    }
}
