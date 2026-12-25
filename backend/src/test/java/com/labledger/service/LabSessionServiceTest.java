package com.labledger.service;

import com.labledger.dto.CreateLabSessionRequestDto;
import com.labledger.dto.CreateLabSessionResponseDto;
import com.labledger.dto.UpdateLabSessionRequestDto;
import com.labledger.entity.Batch;
import com.labledger.entity.Experiment;
import com.labledger.entity.Lab;
import com.labledger.entity.LabSession;
import com.labledger.entity.Professor;
import com.labledger.entity.ProfessorSubject;
import com.labledger.entity.student;
import com.labledger.entity.subject;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.InvalidRequestException;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.exception.SessionModificationNotAllowedException;
import com.labledger.repository.AttendanceRepository;
import com.labledger.repository.BatchRepository;
import com.labledger.repository.ExperimentRepository;
import com.labledger.repository.LabRespository;
import com.labledger.repository.LabSessionRepository;
import com.labledger.repository.ProfessorRepository;
import com.labledger.repository.ProfessorSubjectRepository;
import com.labledger.repository.StudentRepository;
import com.labledger.repository.SubjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LabSessionServiceTest {

    @Mock private LabSessionRepository labSessionRepository;
    @Mock private ProfessorRepository professorRepository;
    @Mock private LabRespository labRespository;
    @Mock private ProfessorSubjectRepository professorSubjectRepository;
    @Mock private BatchRepository batchRepository;
    @Mock private SubjectRepository subjectRepository;
    @Mock private StudentRepository studentRepository;
    @Mock private AttendanceRepository attendanceRepository;
    @Mock private ExperimentRepository experimentRepository;

    @InjectMocks
    private LabSessionService labSessionService;

    private Professor professor;
    private Lab lab;
    private ProfessorSubject professorSubject;
    private Batch batch;
    private subject subj;
    private LocalDate futureDate;

    @BeforeEach
    void setUp() {
        professor = new Professor();
        professor.setId(10L);
        professor.setFacultyId("FAC-101");
        professor.setName("Dr. Rao");

        lab = new Lab();
        lab.setId(20L);
        lab.setName("Systems Lab 1");

        batch = new Batch();
        batch.setId(40L);
        batch.setName("COMP-A1");

        subj = new subject();
        subj.setId(50L);
        subj.setCode("DBMS");
        subj.setName("Database Management Systems");

        professorSubject = new ProfessorSubject();
        professorSubject.setId(30L);
        professorSubject.setProfessor(professor);
        professorSubject.setSubject(subj);

        futureDate = LocalDate.now().plusDays(1);
    }

    private CreateLabSessionRequestDto validCreateDto() {
        CreateLabSessionRequestDto dto = new CreateLabSessionRequestDto();
        dto.setFaculty_id("FAC-101");
        dto.setLab_name("Systems Lab 1");
        dto.setBatch_name("COMP-A1");
        dto.setSubject_name("DBMS");
        dto.setSessionDate(futureDate);
        dto.setStartTime(LocalTime.of(10, 0));
        dto.setEndTime(LocalTime.of(12, 0));
        return dto;
    }

    private LabSession existingSession(Long id) {
        LabSession session = new LabSession();
        session.setId(id);
        session.setProfessorSubject(professorSubject);
        session.setLab(lab);
        session.setBatch(batch);
        session.setSessionDate(futureDate);
        session.setStartTime(LocalTime.of(10, 0));
        session.setEndTime(LocalTime.of(12, 0));
        return session;
    }

    @Test
    void createSession_success() {
        CreateLabSessionRequestDto dto = validCreateDto();

        when(professorRepository.findByFacultyId("FAC-101")).thenReturn(professor);
        when(subjectRepository.findByCodeIgnoreCase("DBMS")).thenReturn(Optional.of(subj));
        when(professorSubjectRepository.findByProfessorIdAndSubjectIdWithDetails(10L, 50L))
                .thenReturn(Optional.of(professorSubject));
        when(labRespository.findByName("Systems Lab 1")).thenReturn(Optional.of(lab));
        when(batchRepository.findByName("COMP-A1")).thenReturn(Optional.of(batch));
        when(labSessionRepository.findOverlappingLabSessions(any(), any(), any(), any())).thenReturn(List.of());
        when(labSessionRepository.findOverlappingBatchSessions(any(), any(), any(), any())).thenReturn(List.of());
        when(labSessionRepository.findOverlappingProfessorSessions(any(), any(), any(), any())).thenReturn(List.of());
        when(labSessionRepository.save(any(LabSession.class))).thenAnswer(inv -> {
            LabSession s = inv.getArgument(0);
            s.setId(100L);
            return s;
        });

        CreateLabSessionResponseDto response = labSessionService.createSession(dto);

        assertEquals(100L, response.getId());
        assertEquals("Systems Lab 1", response.getLabName());
        assertEquals("FAC-101", response.getFacultyId());
        assertEquals("COMP-A1", response.getBatchName());
        assertEquals("DBMS", response.getSubjectCode());
        verify(labSessionRepository).save(any(LabSession.class));
    }

    @Test
    void createSession_throwsInvalidRequest_whenEndTimeNotAfterStartTime() {
        CreateLabSessionRequestDto dto = validCreateDto();
        dto.setStartTime(LocalTime.of(12, 0));
        dto.setEndTime(LocalTime.of(10, 0));

        assertThrows(InvalidRequestException.class, () -> labSessionService.createSession(dto));
        verifyNoInteractions(labSessionRepository);
    }

    @Test
    void createSession_throwsInvalidRequest_whenProfessorNotAssignedToSubject() {
        CreateLabSessionRequestDto dto = validCreateDto();

        when(professorRepository.findByFacultyId("FAC-101")).thenReturn(professor);
        when(subjectRepository.findByCodeIgnoreCase("DBMS")).thenReturn(Optional.of(subj));
        when(professorSubjectRepository.findByProfessorIdAndSubjectIdWithDetails(10L, 50L))
                .thenReturn(Optional.empty());

        assertThrows(InvalidRequestException.class, () -> labSessionService.createSession(dto));
    }

    @Test
    void createSession_throwsDuplicateResource_whenLabOverlaps() {
        CreateLabSessionRequestDto dto = validCreateDto();

        when(professorRepository.findByFacultyId("FAC-101")).thenReturn(professor);
        when(subjectRepository.findByCodeIgnoreCase("DBMS")).thenReturn(Optional.of(subj));
        when(professorSubjectRepository.findByProfessorIdAndSubjectIdWithDetails(10L, 50L))
                .thenReturn(Optional.of(professorSubject));
        when(labRespository.findByName("Systems Lab 1")).thenReturn(Optional.of(lab));
        when(batchRepository.findByName("COMP-A1")).thenReturn(Optional.of(batch));
        when(labSessionRepository.findOverlappingLabSessions(
                eq(20L), eq(futureDate), eq(LocalTime.of(10, 0)), eq(LocalTime.of(12, 0))))
                .thenReturn(List.of(existingSession(99L)));

        assertThrows(DuplicateResourceException.class, () -> labSessionService.createSession(dto));
        verify(labSessionRepository, never()).save(any());
    }

    @Test
    void updateSession_throwsSessionModificationNotAllowed_whenAttendanceExists() {
        UpdateLabSessionRequestDto dto = new UpdateLabSessionRequestDto(
                "FAC-101", null, null, "COMP-A1", "DBMS",
                futureDate, LocalTime.of(14, 0), LocalTime.of(16, 0)
        );
        when(labSessionRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(existingSession(100L)));
        when(attendanceRepository.existsByLabSessionId(100L)).thenReturn(true);

        assertThrows(SessionModificationNotAllowedException.class,
                () -> labSessionService.updateSession(100L, dto));
        verify(labSessionRepository, never()).save(any());
    }

    @Test
    void deleteSession_throwsSessionModificationNotAllowed_whenAttendanceExists() {
        when(labSessionRepository.findById(100L)).thenReturn(Optional.of(existingSession(100L)));
        when(attendanceRepository.existsByLabSessionId(100L)).thenReturn(true);

        assertThrows(SessionModificationNotAllowedException.class,
                () -> labSessionService.deleteSession(100L));
        verify(labSessionRepository, never()).delete(any());
    }

    @Test
    void deleteSession_success_whenNoAttendance() {
        LabSession session = existingSession(100L);
        when(labSessionRepository.findById(100L)).thenReturn(Optional.of(session));
        when(attendanceRepository.existsByLabSessionId(100L)).thenReturn(false);

        labSessionService.deleteSession(100L);
        verify(labSessionRepository).delete(session);
    }

    @Test
    void getSessionsByStudentRollNo_success() {
        student s = new student();
        s.setId(1L);
        s.setRollNo("23101");
        s.setBatch(batch);

        when(studentRepository.findByRollNoWithDetails("23101")).thenReturn(Optional.of(s));
        when(labSessionRepository.findByBatchIdWithDetails(40L)).thenReturn(List.of(existingSession(100L)));

        List<CreateLabSessionResponseDto> sessions = labSessionService.getSessionsByStudentRollNo("23101");
        assertEquals(1, sessions.size());
        assertEquals("COMP-A1", sessions.get(0).getBatchName());
    }

    @Test
    void getSessionById_throwsNotFound_whenMissing() {
        when(labSessionRepository.findByIdWithDetails(999L)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> labSessionService.getSessionById(999L));
    }

    @Test
    void createSession_withMatchingExperiment_setsExperimentFields() {
        CreateLabSessionRequestDto dto = validCreateDto();
        dto.setExperimentId(77L);

        Experiment exp = new Experiment();
        exp.setId(77L);
        exp.setSubject(subj);
        exp.setExpNo((short) 2);
        exp.setTitle("SQL Joins");

        when(professorRepository.findByFacultyId("FAC-101")).thenReturn(professor);
        when(subjectRepository.findByCodeIgnoreCase("DBMS")).thenReturn(Optional.of(subj));
        when(professorSubjectRepository.findByProfessorIdAndSubjectIdWithDetails(10L, 50L))
                .thenReturn(Optional.of(professorSubject));
        when(labRespository.findByName("Systems Lab 1")).thenReturn(Optional.of(lab));
        when(batchRepository.findByName("COMP-A1")).thenReturn(Optional.of(batch));
        when(experimentRepository.findByIdWithDetails(77L)).thenReturn(Optional.of(exp));
        when(labSessionRepository.findOverlappingLabSessions(any(), any(), any(), any())).thenReturn(List.of());
        when(labSessionRepository.findOverlappingBatchSessions(any(), any(), any(), any())).thenReturn(List.of());
        when(labSessionRepository.findOverlappingProfessorSessions(any(), any(), any(), any())).thenReturn(List.of());
        when(labSessionRepository.save(any(LabSession.class))).thenAnswer(inv -> {
            LabSession s = inv.getArgument(0);
            s.setId(101L);
            return s;
        });

        CreateLabSessionResponseDto response = labSessionService.createSession(dto);

        assertEquals(77L, response.getExperimentId());
        assertEquals((short) 2, response.getExperimentNo());
        assertEquals("SQL Joins", response.getExperimentTitle());
    }

    @Test
    void createSession_throwsInvalidRequest_whenExperimentSubjectMismatch() {
        CreateLabSessionRequestDto dto = validCreateDto();
        dto.setExperimentId(88L);

        subject otherSubj = new subject();
        otherSubj.setId(99L);
        otherSubj.setCode("OS");

        Experiment exp = new Experiment();
        exp.setId(88L);
        exp.setSubject(otherSubj);

        when(professorRepository.findByFacultyId("FAC-101")).thenReturn(professor);
        when(subjectRepository.findByCodeIgnoreCase("DBMS")).thenReturn(Optional.of(subj));
        when(professorSubjectRepository.findByProfessorIdAndSubjectIdWithDetails(10L, 50L))
                .thenReturn(Optional.of(professorSubject));
        when(labRespository.findByName("Systems Lab 1")).thenReturn(Optional.of(lab));
        when(batchRepository.findByName("COMP-A1")).thenReturn(Optional.of(batch));
        when(experimentRepository.findByIdWithDetails(88L)).thenReturn(Optional.of(exp));

        assertThrows(InvalidRequestException.class, () -> labSessionService.createSession(dto));
        verify(labSessionRepository, never()).save(any());
    }

    @Test
    void createSession_throwsNotFound_whenExperimentMissing() {
        CreateLabSessionRequestDto dto = validCreateDto();
        dto.setExperimentId(999L);

        when(professorRepository.findByFacultyId("FAC-101")).thenReturn(professor);
        when(subjectRepository.findByCodeIgnoreCase("DBMS")).thenReturn(Optional.of(subj));
        when(professorSubjectRepository.findByProfessorIdAndSubjectIdWithDetails(10L, 50L))
                .thenReturn(Optional.of(professorSubject));
        when(labRespository.findByName("Systems Lab 1")).thenReturn(Optional.of(lab));
        when(batchRepository.findByName("COMP-A1")).thenReturn(Optional.of(batch));
        when(experimentRepository.findByIdWithDetails(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> labSessionService.createSession(dto));
        verify(labSessionRepository, never()).save(any());
    }
}
