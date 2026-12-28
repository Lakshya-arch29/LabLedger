package com.labledger.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.labledger.dto.ChangePasswordRequestDto;
import com.labledger.dto.CreateUserResponseDto;
import com.labledger.dto.DisableUserRequestDto;
import com.labledger.dto.UpdateUserEmailRequestDto;
import com.labledger.dto.UserDirectoryEntryDto;
import com.labledger.entity.RoleEnum;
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

import java.util.List;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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

    @Test
    void updateEmail_returns200_withUpdatedEmail() throws Exception {
        UpdateUserEmailRequestDto req = new UpdateUserEmailRequestDto("new@example.com", 0L);
        CreateUserResponseDto resp = new CreateUserResponseDto();
        resp.setUsername("student1");
        resp.setEmail("new@example.com");
        resp.setMessage("Email updated successfully");
        when(userService.updateEmail("student1", "new@example.com", 0L)).thenReturn(resp);

        mockMvc.perform(patch("/api/users/student1/email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("new@example.com"))
                .andExpect(jsonPath("$.message").value("Email updated successfully"));

        verify(userService).updateEmail("student1", "new@example.com", 0L);
    }

    @Test
    void updateEmail_returns400_onInvalidEmail() throws Exception {
        UpdateUserEmailRequestDto req = new UpdateUserEmailRequestDto("not-an-email", 0L);

        mockMvc.perform(patch("/api/users/student1/email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));

        verifyNoInteractions(userService);
    }

    @Test
    void getUserDirectory_returnsCombinedEntries() throws Exception {
        UserDirectoryEntryDto entry = UserDirectoryEntryDto.builder()
                .username("Professor-01")
                .email("prof@example.com")
                .role(RoleEnum.PROFESSOR)
                .active(true)
                .version(0L)
                .name("Prof. One")
                .identifier("FAC-01")
                .assigned(List.of("DBMS", "DSUJ"))
                .build();
        when(userService.getUserDirectory(RoleEnum.PROFESSOR)).thenReturn(List.of(entry));

        mockMvc.perform(get("/api/users/directory").param("role", "PROFESSOR"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].username").value("Professor-01"))
                .andExpect(jsonPath("$[0].identifier").value("FAC-01"))
                .andExpect(jsonPath("$[0].assigned[0]").value("DBMS"));

        verify(userService).getUserDirectory(RoleEnum.PROFESSOR);
    }
}
