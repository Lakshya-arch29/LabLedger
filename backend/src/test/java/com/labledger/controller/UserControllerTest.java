package com.labledger.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.labledger.dto.ChangePasswordRequestDto;
import com.labledger.dto.DisableUserRequestDto;
import com.labledger.exception.GlobalExceptionHandler;
import com.labledger.repository.UserRespository;
import com.labledger.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class UserControllerTest {

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @Mock
    private UserService userService;

    @Mock
    private UserRespository userRespository;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        mockMvc = MockMvcBuilders
                .standaloneSetup(new UserController(userService, userRespository))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void changeDefaultPassword_readsPasswordsFromRequestBody() throws Exception {
        ChangePasswordRequestDto req = new ChangePasswordRequestDto("student1", "newSecret123");
        when(userService.changeDefaultPassword("student1", "student1", "newSecret123"))
                .thenReturn("Password changed successfully!");

        mockMvc.perform(patch("/api/users/student1/password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password changed successfully!"));

        verify(userService).changeDefaultPassword("student1", "student1", "newSecret123");
    }

    @Test
    void changeDefaultPassword_returns400_onShortNewPassword() throws Exception {
        ChangePasswordRequestDto req = new ChangePasswordRequestDto("student1", "short");

        mockMvc.perform(patch("/api/users/student1/password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));

        verifyNoInteractions(userService);
    }

    @Test
    void inactiveAUser_readsPasswordFromRequestBody() throws Exception {
        DisableUserRequestDto req = new DisableUserRequestDto("Hod@12345");
        when(userService.disableAuser("student1", "Hod@12345"))
                .thenReturn("User is now InActive");

        mockMvc.perform(patch("/api/users/student1/deactivate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("User is now InActive"));

        verify(userService).disableAuser("student1", "Hod@12345");
    }

    @Test
    void inactiveAUser_returns400_onBlankPassword() throws Exception {
        DisableUserRequestDto req = new DisableUserRequestDto("");

        mockMvc.perform(patch("/api/users/student1/deactivate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));

        verifyNoInteractions(userService);
    }
}
