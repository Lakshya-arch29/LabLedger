package com.labledger.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.labledger.config.CorsConfig;
import com.labledger.config.SecurityConfig;
import com.labledger.dto.ChangePasswordRequestDto;
import com.labledger.dto.LoginRequestDto;
import com.labledger.entity.Batch;
import com.labledger.entity.RoleEnum;
import com.labledger.entity.student;
import com.labledger.entity.users;
import com.labledger.repository.LabAssistantRepository;
import com.labledger.repository.LabRespository;
import com.labledger.repository.ProfessorRepository;
import com.labledger.repository.ProfessorSubjectRepository;
import com.labledger.repository.StudentRepository;
import com.labledger.repository.UserRespository;
import com.labledger.security.JwtAuthenticationFilter;
import com.labledger.security.JwtService;
import com.labledger.service.AuthService;
import com.labledger.service.CustomUserDetailService;
import com.labledger.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AuthController.class)
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        CustomUserDetailService.class,
        JwtService.class,
        JwtAuthenticationFilter.class,
        AuthService.class,
        UserService.class,
        AuthControllerTest.TestProtectedController.class
})
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockBean
    private UserRespository userRespository;

    @MockBean
    private StudentRepository studentRepository;

    @MockBean
    private ProfessorRepository professorRepository;

    @MockBean
    private LabAssistantRepository labAssistantRepository;

    @MockBean
    private LabRespository labRespository;

    @MockBean
    private ProfessorSubjectRepository professorSubjectRepository;

    @TestConfiguration
    static class TestProtectedController {
        @RestController
        static class ProtectedEndpoint {
            @GetMapping("/api/test-hod-only")
            @PreAuthorize("hasRole('HOD')")
            public String hodOnly() {
                return "hod";
            }
        }
    }

    private users activeUser(Long id, String username, String rawPassword, RoleEnum role) {
        users u = new users();
        u.setId(id);
        u.setUsername(username);
        u.setEmail(username + "@labledger.local");
        u.setDob(LocalDate.of(2004, 5, 10));
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setRole(role);
        u.setActive(true);
        return u;
    }

    @Test
    void login_returnsJwtAndAllowsMeAndChangePassword() throws Exception {
        users user = activeUser(1L, "student1", "student1", RoleEnum.STUDENT);
        when(userRespository.findByUsername("student1")).thenReturn(Optional.of(user));

        Batch batch = new Batch();
        batch.setId(10L);
        batch.setName("COMP-A1");

        student stu = new student();
        stu.setId(5L);
        stu.setUser(user);
        stu.setName("Aarav Sharma");
        stu.setRollNo("1");
        stu.setBatch(batch);
        when(studentRepository.findByUserIdWithDetails(1L)).thenReturn(Optional.of(stu));

        LoginRequestDto loginReq = new LoginRequestDto("student1", "student1");
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.username").value("student1"))
                .andExpect(jsonPath("$.role").value("STUDENT"))
                .andExpect(jsonPath("$.passwordChangeRequired").value(true))
                .andReturn();

        JsonNode json = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String token = json.get("accessToken").asText();
        assertThat(loginResult.getRequest().getSession(false)).isNull();

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("student1"))
                .andExpect(jsonPath("$.email").value("student1@labledger.local"))
                .andExpect(jsonPath("$.role").value("STUDENT"))
                .andExpect(jsonPath("$.rollNo").value("1"))
                .andExpect(jsonPath("$.batchName").value("COMP-A1"));

        ChangePasswordRequestDto changeReq = new ChangePasswordRequestDto("student1", "newSecret123");
        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(changeReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password changed successfully!"));

        verify(userRespository).save(user);
    }

    @Test
    void login_withInvalidPassword_returns401() throws Exception {
        users user = activeUser(1L, "student1", "secret123", RoleEnum.STUDENT);
        when(userRespository.findByUsername("student1")).thenReturn(Optional.of(user));

        LoginRequestDto req = new LoginRequestDto("student1", "wrongpass");
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Invalid username or password"));
    }

    @Test
    void login_withDisabledUser_returns401() throws Exception {
        users user = activeUser(1L, "student1", "secret123", RoleEnum.STUDENT);
        user.setActive(false);
        when(userRespository.findByUsername("student1")).thenReturn(Optional.of(user));

        LoginRequestDto req = new LoginRequestDto("student1", "secret123");
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("User account is disabled"));
    }

    @Test
    void me_withoutToken_returns401Json() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Authentication required"));
    }

    @Test
    void forbiddenEndpoint_returns403Json() throws Exception {
        users user = activeUser(1L, "student1", "secret123", RoleEnum.STUDENT);
        when(userRespository.findByUsername("student1")).thenReturn(Optional.of(user));

        LoginRequestDto loginReq = new LoginRequestDto("student1", "secret123");
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.passwordChangeRequired").value(false))
                .andReturn();

        String token = objectMapper.readTree(loginResult.getResponse().getContentAsString())
                .get("accessToken").asText();

        mockMvc.perform(get("/api/test-hod-only")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.message").value("Access denied"));
    }
}
