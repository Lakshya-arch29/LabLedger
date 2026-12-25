package com.labledger.service;

import com.labledger.dto.ProfessorExperimentStatusDto;
import com.labledger.dto.ProfessorSubjectResponseDto;
import com.labledger.entity.Experiment;
import com.labledger.entity.Professor;
import com.labledger.entity.ProfessorSubject;
import com.labledger.entity.subject;
import com.labledger.entity.users;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.repository.LabSessionRepository;
import com.labledger.repository.MarksRepository;
import com.labledger.repository.ProfessorRepository;
import com.labledger.repository.ProfessorSubjectRepository;
import com.labledger.repository.UserRespository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProfessorServiceTest {

    @Mock private ProfessorRepository professorRepository;
    @Mock private UserService userService;
    @Mock private UserRespository userRespository;
    @Mock private ProfessorSubjectRepository professorSubjectRepository;
    @Mock private LabSessionRepository labSessionRepository;
    @Mock private MarksRepository marksRepository;
    @Mock private ExperimentService experimentService;

    @InjectMocks
    private ProfessorService professorService;

    private users user;
    private Professor professor;
    private subject dbms;
    private ProfessorSubject professorSubject;
    private Experiment exp1;
    private Experiment exp2;

    @BeforeEach
    void setUp() {
        user = new users();
        user.setId(1L);
        user.setUsername("prof.anjali");

        professor = new Professor();
        professor.setId(5L);
        professor.setFacultyId("FAC-014");
        professor.setName("Dr. Anjali");
        professor.setUser(user);

        dbms = new subject();
        dbms.setId(10L);
        dbms.setCode("DBMS");
        dbms.setName("Database Management Systems");

        professorSubject = new ProfessorSubject();
        professorSubject.setId(20L);
        professorSubject.setProfessor(professor);
        professorSubject.setSubject(dbms);

        exp1 = new Experiment();
        exp1.setId(101L);
        exp1.setSubject(dbms);
        exp1.setExpNo((short) 1);
        exp1.setTitle("ER Modeling");
        exp1.setMaxMarks((short) 20);
        exp1.setVersion(0L);

        exp2 = new Experiment();
        exp2.setId(102L);
        exp2.setSubject(dbms);
        exp2.setExpNo((short) 2);
        exp2.setTitle("SQL Joins");
        exp2.setMaxMarks((short) 20);
        exp2.setVersion(1L);
    }

    @Test
    void getAssignedSubjects_returnsList() {
        when(userRespository.findByUsername("prof.anjali")).thenReturn(Optional.of(user));
        when(professorRepository.findByUserId(1L)).thenReturn(Optional.of(professor));
        when(professorSubjectRepository.findAllByProfessorIdWithDetails(5L))
                .thenReturn(List.of(professorSubject));

        List<ProfessorSubjectResponseDto> result = professorService.getAssignedSubjects("prof.anjali");

        assertEquals(1, result.size());
        assertEquals("DBMS", result.get(0).getSubjectCode());
        assertEquals("FAC-014", result.get(0).getFacultyId());
    }

    @Test
    void getAssignedSubjects_throwsNotFound_whenProfileMissing() {
        when(userRespository.findByUsername("prof.anjali")).thenReturn(Optional.of(user));
        when(professorRepository.findByUserId(1L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> professorService.getAssignedSubjects("prof.anjali"));
    }

    @Test
    void getExperimentStatusForSubject_onlyReturnsExperimentsFromProfessorSessions() {
        when(userRespository.findByUsername("prof.anjali")).thenReturn(Optional.of(user));
        when(professorRepository.findByUserId(1L)).thenReturn(Optional.of(professor));
        when(experimentService.resolveSubjectByNameWithCodeFallback("DBMS")).thenReturn(dbms);
        when(professorSubjectRepository.findByProfessorIdAndSubjectId(5L, 10L))
                .thenReturn(Optional.of(professorSubject));
        when(labSessionRepository.findDistinctExperimentsByProfessorSubjectId(20L))
                .thenReturn(List.of(exp1, exp2));
        when(labSessionRepository.findDistinctBatchIdsByProfessorSubjectId(20L))
                .thenReturn(List.of(100L, 101L));
        when(marksRepository.countMarksByExperimentForSubjectAndBatches(10L, List.of(100L, 101L)))
                .thenReturn(Collections.singletonList(new Object[]{101L, 3L}));

        List<ProfessorExperimentStatusDto> result =
                professorService.getExperimentStatusForSubject("prof.anjali", "DBMS");

        assertEquals(2, result.size());
        assertEquals("DONE", result.get(0).getStatus());
        assertEquals(3L, result.get(0).getGradedCount());
        assertEquals("REMAINING", result.get(1).getStatus());
        assertEquals(0L, result.get(1).getGradedCount());
    }

    @Test
    void getExperimentStatusForSubject_returnsEmptyList_whenNoSessionExperimentsLinked() {
        when(userRespository.findByUsername("prof.anjali")).thenReturn(Optional.of(user));
        when(professorRepository.findByUserId(1L)).thenReturn(Optional.of(professor));
        when(experimentService.resolveSubjectByNameWithCodeFallback("DBMS")).thenReturn(dbms);
        when(professorSubjectRepository.findByProfessorIdAndSubjectId(5L, 10L))
                .thenReturn(Optional.of(professorSubject));
        when(labSessionRepository.findDistinctExperimentsByProfessorSubjectId(20L))
                .thenReturn(List.of());

        List<ProfessorExperimentStatusDto> result =
                professorService.getExperimentStatusForSubject("prof.anjali", "DBMS");

        assertEquals(0, result.size());
        verifyNoInteractions(marksRepository);
    }

    @Test
    void getExperimentStatusForSubject_throwsAccessDenied_whenNotAssigned() {
        when(userRespository.findByUsername("prof.anjali")).thenReturn(Optional.of(user));
        when(professorRepository.findByUserId(1L)).thenReturn(Optional.of(professor));
        when(experimentService.resolveSubjectByNameWithCodeFallback("DBMS")).thenReturn(dbms);
        when(professorSubjectRepository.findByProfessorIdAndSubjectId(5L, 10L))
                .thenReturn(Optional.empty());

        assertThrows(AccessDeniedException.class,
                () -> professorService.getExperimentStatusForSubject("prof.anjali", "DBMS"));
        verifyNoInteractions(labSessionRepository, marksRepository);
    }
}
