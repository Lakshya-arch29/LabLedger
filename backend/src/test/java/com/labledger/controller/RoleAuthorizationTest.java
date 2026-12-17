package com.labledger.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.labledger.config.CorsConfig;
import com.labledger.config.SecurityConfig;
import com.labledger.dto.AttendanceEntryRequestDto;
import com.labledger.dto.BatchAttendanceSummaryResponseDto;
import com.labledger.dto.CreateExperimentRequestDto;
import com.labledger.dto.CreateLabResponseDto;
import com.labledger.dto.CreateLabSessionRequestDto;
import com.labledger.dto.CreateLabSessionResponseDto;
import com.labledger.dto.CreateStudentResponseDto;
import com.labledger.dto.EnterMarkRequestDto;
import com.labledger.dto.ExperimentResponseDto;
import com.labledger.dto.MarkAttendanceRequestDto;
import com.labledger.dto.SessionAttendanceResponseDto;
import com.labledger.dto.SessionRosterResponseDto;
import com.labledger.dto.StudentAttendanceResponseDto;
import com.labledger.entity.AttendanceEnum;
import com.labledger.entity.Batch;
import com.labledger.entity.Lab;
import com.labledger.entity.LabAssistant;
import com.labledger.entity.LabSession;
import com.labledger.entity.Professor;
import com.labledger.entity.ProfessorSubject;
import com.labledger.entity.RoleEnum;
import com.labledger.entity.student;
import com.labledger.entity.subject;
import com.labledger.entity.users;
import com.labledger.repository.LabAssistantRepository;
import com.labledger.repository.LabRespository;
import com.labledger.repository.LabSessionRepository;
import com.labledger.repository.ProfessorRepository;
import com.labledger.repository.StudentRepository;
import com.labledger.repository.UserRespository;
import com.labledger.security.AuthorizationService;
import com.labledger.security.JwtAuthenticationFilter;
import com.labledger.security.JwtService;
import com.labledger.service.AttendanceService;
import com.labledger.service.BatchService;
import com.labledger.service.CustomUserDetailService;
import com.labledger.service.ExperimentService;
import com.labledger.service.LabAssistantService;
import com.labledger.service.LabService;
import com.labledger.service.LabSessionService;
import com.labledger.service.MarksService;
import com.labledger.service.ProfessorService;
import com.labledger.service.StudentService;
import com.labledger.service.SubjectService;
import com.labledger.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {
        UserController.class,
        StudentController.class,
        ProfessorController.class,
        LabAssistantController.class,
        BatchController.class,
        SubjectController.class,
        LabController.class,
        LabSessionController.class,
        AttendanceController.class,
        ExperimentController.class,
        MarksController.class
})
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        CustomUserDetailService.class,
        JwtService.class,
        JwtAuthenticationFilter.class,
        AuthorizationService.class
})
class RoleAuthorizationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockBean private UserRespository userRespository;
    @MockBean private StudentRepository studentRepository;
    @MockBean private LabAssistantRepository labAssistantRepository;
    @MockBean private LabRespository labRespository;
    @MockBean private LabSessionRepository labSessionRepository;
    @MockBean private ProfessorRepository professorRepository;

    @MockBean private UserService userService;
    @MockBean private StudentService studentService;
    @MockBean private ProfessorService professorService;
    @MockBean private LabAssistantService labAssistantService;
    @MockBean private BatchService batchService;
    @MockBean private SubjectService subjectService;
    @MockBean private LabService labService;
    @MockBean private LabSessionService labSessionService;
    @MockBean private AttendanceService attendanceService;
    @MockBean private ExperimentService experimentService;
    @MockBean private MarksService marksService;

    private String tokenFor(Long userId, String username, RoleEnum role) {
        users u = new users();
        u.setId(userId);
        u.setUsername(username);
        u.setPasswordHash(passwordEncoder.encode("secret123"));
        u.setRole(role);
        u.setActive(true);
        when(userRespository.findByUsername(username)).thenReturn(Optional.of(u));
        return jwtService.generateToken(new com.labledger.entity.CustomUserDetail(u));
    }

    private LabAssistant assistant(Long id, Long userId, String staffId) {
        users u = new users();
        u.setId(userId);
        u.setUsername("la_" + staffId);
        u.setRole(RoleEnum.LAB_ASSISTANT);
        u.setActive(true);

        LabAssistant la = new LabAssistant();
        la.setId(id);
        la.setUser(u);
        la.setStaffId(staffId);
        la.setName("Assistant " + staffId);
        la.setIsassigned(true);
        return la;
    }

    private Lab lab(Long id, String name, LabAssistant assistant) {
        Lab l = new Lab();
        l.setId(id);
        l.setName(name);
        l.setAssistant(assistant);
        return l;
    }

    private LabSession session(Long id, Lab lab, Professor professor) {
        subject subj = new subject();
        subj.setId(50L);
        subj.setCode("DBMS");
        subj.setName("Database Management Systems");

        ProfessorSubject ps = new ProfessorSubject();
        ps.setId(id + 1000);
        ps.setProfessor(professor);
        ps.setSubject(subj);

        LabSession s = new LabSession();
        s.setId(id);
        s.setProfessorSubject(ps);
        s.setLab(lab);
        return s;
    }

    private Professor professor(Long id, Long userId, String facultyId) {
        users u = new users();
        u.setId(userId);
        u.setUsername("prof_" + facultyId);
        u.setRole(RoleEnum.PROFESSOR);
        u.setActive(true);

        Professor p = new Professor();
        p.setId(id);
        p.setUser(u);
        p.setFacultyId(facultyId);
        p.setName("Prof. " + facultyId);
        return p;
    }

    @Test
    void student_canViewOwnRecords_butGets403ForAnotherStudentOrStaffRoutes() throws Exception {
        String token = tokenFor(1L, "stu1", RoleEnum.STUDENT);

        Batch batch = new Batch();
        batch.setId(1L);
        batch.setName("COMP-A1");
        student s1 = new student();
        s1.setId(10L);
        s1.setRollNo("1");
        s1.setName("Aarav");
        s1.setBatch(batch);
        when(studentRepository.findByUserIdWithDetails(1L)).thenReturn(Optional.of(s1));

        when(attendanceService.getStudentAttendance("1", null))
                .thenReturn(StudentAttendanceResponseDto.builder().rollNo("1").build());
        when(studentService.getStudentByRollNo("1"))
                .thenReturn(new CreateStudentResponseDto());

        mockMvc.perform(get("/api/students/1/attendance").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/students/1").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // Another student's rollNo -> 403
        mockMvc.perform(get("/api/students/2/attendance").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
        mockMvc.perform(get("/api/students/2/marks").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/students/2/sessions").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/students/2").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        // Staff/HOD routes -> 403
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/sessions").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void labAssistant_onlyViewsAndManagesAssignedLabsAndSessions() throws Exception {
        String token = tokenFor(2L, "la1", RoleEnum.LAB_ASSISTANT);

        LabAssistant la1 = assistant(10L, 2L, "LA-1");
        LabAssistant la2 = assistant(20L, 3L, "LA-2");
        Lab lab1 = lab(100L, "Physics Lab", la1);
        Lab lab2 = lab(200L, "Chemistry Lab", la2);

        Professor prof1 = professor(30L, 3L, "FAC-1");
        when(labAssistantRepository.findByUserId(2L)).thenReturn(Optional.of(la1));
        when(labRespository.findAllByAssistantId(10L)).thenReturn(List.of(lab1));
        when(labRespository.findByName("Chemistry Lab")).thenReturn(Optional.of(lab2));
        when(labSessionRepository.findByIdWithDetails(1000L)).thenReturn(Optional.of(session(1000L, lab1, prof1)));
        when(labSessionRepository.findByIdWithDetails(2000L)).thenReturn(Optional.of(session(2000L, lab2, prof1)));

        // GET /api/labs returns only Physics Lab
        CreateLabResponseDto dto1 = new CreateLabResponseDto();
        dto1.setName("Physics Lab");
        CreateLabResponseDto dto2 = new CreateLabResponseDto();
        dto2.setName("Chemistry Lab");
        when(labService.getAllLabs()).thenReturn(List.of(dto1, dto2));

        mockMvc.perform(get("/api/labs").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Physics Lab"));

        // GET /api/subject/{subjectName}/professors is allowed for staff; POST is HOD-only
        mockMvc.perform(get("/api/subject/DBMS/professors").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/subject/DBMS/professors/FAC-1").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        // GET /api/sessions returns only assigned lab's session
        CreateLabSessionResponseDto sess1 = CreateLabSessionResponseDto.builder().id(1000L).labId(100L).build();
        CreateLabSessionResponseDto sess2 = CreateLabSessionResponseDto.builder().id(2000L).labId(200L).build();
        when(labSessionService.getSessions(null, null, null)).thenReturn(List.of(sess1, sess2));

        mockMvc.perform(get("/api/sessions").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(1000));

        // Filtering by unassigned labId -> 403
        mockMvc.perform(get("/api/sessions").param("labId", "200").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        // Assigned session roster -> 200; unassigned session roster -> 403
        when(attendanceService.getSessionRoster(1000L))
                .thenReturn(SessionRosterResponseDto.builder().sessionId(1000L).build());
        mockMvc.perform(get("/api/sessions/1000/roster").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/sessions/2000/roster").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        // Spoofing another assistant's staffId in attendance or marks -> 403
        MarkAttendanceRequestDto attReq = new MarkAttendanceRequestDto(
                "LA-2",
                List.of(new AttendanceEntryRequestDto("1", AttendanceEnum.PRESENT))
        );
        mockMvc.perform(post("/api/sessions/1000/attendance")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(attReq)))
                .andExpect(status().isForbidden());

        EnterMarkRequestDto markReq = new EnterMarkRequestDto((short) 18, "LA-2");
        mockMvc.perform(put("/api/experiments/1/marks/1")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(markReq)))
                .andExpect(status().isForbidden());

        // HOD/Professor-only or HOD-only endpoints -> 403 for Lab Assistant
        CreateLabSessionRequestDto newSessionReq = new CreateLabSessionRequestDto(
                "FAC-1", "Physics Lab", null, "COMP-A1", "DBMS",
                LocalDate.now().plusDays(1), LocalTime.of(10, 0), LocalTime.of(12, 0)
        );
        mockMvc.perform(post("/api/sessions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(newSessionReq)))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/sessions/1000").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/marks/1/history").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/batches/1/attendance").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void professorAndHod_permissionsEnforced() throws Exception {
        String profToken = tokenFor(3L, "prof1", RoleEnum.PROFESSOR);
        String hodToken = tokenFor(4L, "hod1", RoleEnum.HOD);

        Professor prof1 = professor(30L, 3L, "FAC-1");
        Professor prof2 = professor(40L, 5L, "FAC-2");
        LabAssistant la1 = assistant(10L, 2L, "LA-1");
        Lab lab1 = lab(100L, "Physics Lab", la1);

        when(professorRepository.findByUserId(3L)).thenReturn(Optional.of(prof1));
        when(labSessionRepository.findByIdWithDetails(1000L)).thenReturn(Optional.of(session(1000L, lab1, prof1)));
        when(labSessionRepository.findByIdWithDetails(2000L)).thenReturn(Optional.of(session(2000L, lab1, prof2)));

        CreateLabSessionResponseDto ownSess = CreateLabSessionResponseDto.builder()
                .id(1000L).labId(100L).facultyId("FAC-1").build();
        CreateLabSessionResponseDto otherSess = CreateLabSessionResponseDto.builder()
                .id(2000L).labId(100L).facultyId("FAC-2").build();
        when(labSessionService.getSessions(null, null, null)).thenReturn(List.of(ownSess, otherSess));
        when(labSessionService.getSessionById(1000L)).thenReturn(ownSess);
        when(attendanceService.getSessionAttendance(1000L))
                .thenReturn(SessionAttendanceResponseDto.builder().sessionId(1000L).build());

        // Professor sees only sessions assigned to them
        mockMvc.perform(get("/api/sessions").header("Authorization", "Bearer " + profToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(1000));
        mockMvc.perform(get("/api/sessions/1000").header("Authorization", "Bearer " + profToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/sessions/2000").header("Authorization", "Bearer " + profToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/sessions/1000/attendance").header("Authorization", "Bearer " + profToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/sessions/2000/attendance").header("Authorization", "Bearer " + profToken))
                .andExpect(status().isForbidden());

        when(attendanceService.getBatchAttendanceSummary(1L, null, null))
                .thenReturn(BatchAttendanceSummaryResponseDto.builder().batchId(1L).build());
        when(experimentService.addExperiment(eq("DBMS"), any()))
                .thenReturn(ExperimentResponseDto.builder().id(1L).build());

        // Professor allowed on batch attendance & experiment creation
        mockMvc.perform(get("/api/batches/1/attendance").header("Authorization", "Bearer " + profToken))
                .andExpect(status().isOk());
        CreateExperimentRequestDto expReq = new CreateExperimentRequestDto((short) 1, "ER Model", (short) 20);
        mockMvc.perform(post("/api/subjects/DBMS/experiments")
                        .header("Authorization", "Bearer " + profToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(expReq)))
                .andExpect(status().isCreated());

        // Professor forbidden on HOD-only, Assistant-only, & session creation endpoints
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + profToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/sessions/1000/roster").header("Authorization", "Bearer " + profToken))
                .andExpect(status().isForbidden());

        // HOD allowed on users & session deletion, forbidden on assistant-only marks entry
        when(userService.GetallActiveUsers()).thenReturn(List.of());
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + hodToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/sessions/2000").header("Authorization", "Bearer " + hodToken))
                .andExpect(status().isNoContent());

        EnterMarkRequestDto markReq = new EnterMarkRequestDto((short) 18, "LA-1");
        mockMvc.perform(put("/api/experiments/1/marks/1")
                        .header("Authorization", "Bearer " + hodToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(markReq)))
                .andExpect(status().isForbidden());
    }
}
