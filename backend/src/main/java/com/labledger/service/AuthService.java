package com.labledger.service;

import com.labledger.dto.AuthMeResponseDto;
import com.labledger.dto.ChangePasswordRequestDto;
import com.labledger.dto.LoginRequestDto;
import com.labledger.dto.LoginResponseDto;
import com.labledger.entity.CustomUserDetail;
import com.labledger.entity.RoleEnum;
import com.labledger.entity.users;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.repository.LabAssistantRepository;
import com.labledger.repository.ProfessorRepository;
import com.labledger.repository.StudentRepository;
import com.labledger.repository.UserRespository;
import com.labledger.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserRespository userRespository;
    private final StudentRepository studentRepository;
    private final ProfessorRepository professorRepository;
    private final LabAssistantRepository labAssistantRepository;
    private final UserService userService;

    public AuthService(AuthenticationManager authenticationManager,
                       JwtService jwtService,
                       UserRespository userRespository,
                       StudentRepository studentRepository,
                       ProfessorRepository professorRepository,
                       LabAssistantRepository labAssistantRepository,
                       UserService userService) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userRespository = userRespository;
        this.studentRepository = studentRepository;
        this.professorRepository = professorRepository;
        this.labAssistantRepository = labAssistantRepository;
        this.userService = userService;
    }

    public LoginResponseDto login(LoginRequestDto request) {
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(
                        request.getUsername().trim(),
                        request.getPassword()
                )
        );

        CustomUserDetail userDetails = (CustomUserDetail) authentication.getPrincipal();
        String token = jwtService.generateToken(userDetails);
        String role = userDetails.getRole() != null ? userDetails.getRole().name() : "";
        boolean passwordChangeRequired = userDetails.getUsername().equals(request.getPassword());

        return LoginResponseDto.builder()
                .accessToken(token)
                .tokenType("Bearer")
                .expiresIn(jwtService.getExpirationMs())
                .username(userDetails.getUsername())
                .role(role)
                .message(passwordChangeRequired
                        ? "Login successful. Please change your temporary password."
                        : "Login successful")
                .passwordChangeRequired(passwordChangeRequired)
                .build();
    }

    @Transactional(readOnly = true)
    public AuthMeResponseDto getCurrentUser(String username) {
        users user = userRespository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        AuthMeResponseDto.AuthMeResponseDtoBuilder builder = AuthMeResponseDto.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .dob(user.getDob())
                .role(user.getRole())
                .active(user.isActive());

        if (user.getRole() == RoleEnum.STUDENT) {
            studentRepository.findByUserIdWithDetails(user.getId()).ifPresent(s -> builder
                    .name(s.getName())
                    .rollNo(s.getRollNo())
                    .batchName(s.getBatch().getName()));
        } else if (user.getRole() == RoleEnum.PROFESSOR) {
            professorRepository.findByUserId(user.getId()).ifPresent(p -> builder
                    .name(p.getName())
                    .facultyId(p.getFacultyId()));
        } else if (user.getRole() == RoleEnum.LAB_ASSISTANT) {
            labAssistantRepository.findByUserId(user.getId()).ifPresent(la -> builder
                    .name(la.getName())
                    .staffId(la.getStaffId()));
        }

        return builder.build();
    }

    @Transactional
    public String changePassword(String username, ChangePasswordRequestDto request) {
        return userService.changeDefaultPassword(
                username,
                request.getOldPassword(),
                request.getNewPassword()
        );
    }
}
