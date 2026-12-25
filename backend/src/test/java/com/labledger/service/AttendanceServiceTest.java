package com.labledger.service;

import com.labledger.dto.AttendanceCalendarDayDto;
import com.labledger.dto.AttendanceEntryRequestDto;
import com.labledger.dto.BatchAttendanceSummaryResponseDto;
import com.labledger.dto.MarkAttendanceRequestDto;
import com.labledger.dto.SessionAttendanceResponseDto;
import com.labledger.dto.SessionRosterResponseDto;
import com.labledger.dto.StudentAttendanceResponseDto;
import com.labledger.entity.Attendance;
import com.labledger.entity.AttendanceEnum;
import com.labledger.entity.Batch;
import com.labledger.entity.Lab;
import com.labledger.entity.LabAssistant;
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
import com.labledger.repository.LabAssistantRepository;
import com.labledger.repository.LabSessionRepository;
import com.labledger.repository.StudentRepository;
import com.labledger.repository.SubjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AttendanceServiceTest {

    @Mock
    private AttendanceRepository attendanceRepository;
    @Mock
    private LabSessionRepository labSessionRepository;
    @Mock
    private StudentRepository studentRepository;
    @Mock
    private LabAssistantRepository labAssistantRepository;
    @Mock
    private BatchRepository batchRepository;
    @Mock
    private SubjectRepository subjectRepository;
    @Mock
    private ExperimentService experimentService;

    @InjectMocks
    private AttendanceService attendanceService;

    private LabAssistant assignedAssistant;
    private LabAssistant otherAssistant;
    private Batch batch;
    private subject subj;
    private LabSession session;
    private student student1;
    private student student2;

    @BeforeEach
    void setUp() {
        assignedAssistant = new LabAssistant();
        assignedAssistant.setId(1L);
        assignedAssistant.setStaffId("LA-101");
        assignedAssistant.setName("Ramesh");

        otherAssistant = new LabAssistant();
        otherAssistant.setId(2L);
        otherAssistant.setStaffId("LA-202");
        otherAssistant.setName("Suresh");

        Lab lab = new Lab();
        lab.setId(10L);
        lab.setName("DSUJ-306");
        lab.setAssistant(assignedAssistant);

        Professor professor = new Professor();
        professor.setId(20L);
        professor.setFacultyId("FAC-1");
        professor.setName("Dr. Rao");

        batch = new Batch();
        batch.setId(40L);
        batch.setName("COMP-A1");

        subj = new subject();
        subj.setId(50L);
        subj.setCode("DBMS");
        subj.setName("Database Management Systems");

        ProfessorSubject professorSubject = new ProfessorSubject();
        professorSubject.setId(30L);
        professorSubject.setSubject(subj);
        professorSubject.setProfessor(professor);

        session = new LabSession();
        session.setId(100L);
        session.setProfessorSubject(professorSubject);
        session.setLab(lab);
        session.setBatch(batch);
        session.setSessionDate(LocalDate.of(2026, 12, 15));
        session.setStartTime(LocalTime.of(10, 0));
        session.setEndTime(LocalTime.of(12, 0));

        student1 = new student();
        student1.setId(101L);
        student1.setRollNo("1");
        student1.setName("Aarav");
        student1.setBatch(batch);

        student2 = new student();
        student2.setId(102L);
        student2.setRollNo("2");
        student2.setName("Diya");
        student2.setBatch(batch);
    }

    @Test
    void getSessionRoster_returnsSessionInfoAndSortedStudents() {
        when(labSessionRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(session));
        when(studentRepository.findByBatchIdWithDetails(40L)).thenReturn(List.of(student2, student1));
        when(attendanceRepository.existsByLabSessionId(100L)).thenReturn(false);

        SessionRosterResponseDto roster = attendanceService.getSessionRoster(100L);

        assertEquals(100L, roster.getSessionId());
        assertEquals("DSUJ-306", roster.getLabName());
        assertFalse(roster.isAttendanceMarked());
        assertEquals(2, roster.getStudents().size());
        assertEquals("1", roster.getStudents().get(0).getRollNo());
        assertEquals("2", roster.getStudents().get(1).getRollNo());
    }

    @Test
    void submitAttendance_success_whenAllRosterStudentsIncluded() {
        MarkAttendanceRequestDto dto = new MarkAttendanceRequestDto(
                "LA-101",
                List.of(
                        new AttendanceEntryRequestDto("1", AttendanceEnum.PRESENT),
                        new AttendanceEntryRequestDto("2", AttendanceEnum.ABSENT)));

        when(labSessionRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(session));
        when(attendanceRepository.existsByLabSessionId(100L)).thenReturn(false);
        when(labAssistantRepository.findBystaffId("LA-101")).thenReturn(assignedAssistant);
        when(studentRepository.findByBatchIdWithDetails(40L)).thenReturn(List.of(student1, student2));
        when(attendanceRepository.saveAll(anyList())).thenAnswer(inv -> {
            List<Attendance> list = inv.getArgument(0);
            list.forEach(a -> a.setMarkedAt(Instant.now()));
            return list;
        });

        SessionAttendanceResponseDto res = attendanceService.submitAttendance(100L, dto);

        assertEquals(2, res.getTotalStudents());
        assertEquals(1, res.getPresentCount());
        assertEquals(1, res.getAbsentCount());
    }

    @Test
    void submitAttendance_throwsInvalidRequest_whenStudentMissingFromRoster() {
        MarkAttendanceRequestDto dto = new MarkAttendanceRequestDto(
                "LA-101",
                List.of(new AttendanceEntryRequestDto("1", AttendanceEnum.PRESENT, 0L)));

        when(labSessionRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(session));
        when(attendanceRepository.existsByLabSessionId(100L)).thenReturn(false);
        when(labAssistantRepository.findBystaffId("LA-101")).thenReturn(assignedAssistant);
        when(studentRepository.findByBatchIdWithDetails(40L)).thenReturn(List.of(student1, student2));

        assertThrows(InvalidRequestException.class, () -> attendanceService.submitAttendance(100L, dto));
        verify(attendanceRepository, never()).saveAll(any());
    }

    @Test
    void submitAttendance_throwsInvalidRequest_whenWrongAssistantForLab() {
        MarkAttendanceRequestDto dto = new MarkAttendanceRequestDto(
                "LA-202",
                List.of(new AttendanceEntryRequestDto("1", AttendanceEnum.PRESENT)));

        when(labSessionRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(session));
        when(attendanceRepository.existsByLabSessionId(100L)).thenReturn(false);
        when(labAssistantRepository.findBystaffId("LA-202")).thenReturn(otherAssistant);

        assertThrows(InvalidRequestException.class, () -> attendanceService.submitAttendance(100L, dto));
    }

    @Test
    void submitAttendance_throwsDuplicate_whenAlreadyMarked() {
        MarkAttendanceRequestDto dto = new MarkAttendanceRequestDto(
                "LA-101",
                List.of(new AttendanceEntryRequestDto("1", AttendanceEnum.PRESENT, 0L)));

        when(labSessionRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(session));
        when(attendanceRepository.existsByLabSessionId(100L)).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> attendanceService.submitAttendance(100L, dto));
    }

    @Test
    void updateAttendance_success_updatesStatus() {
        Attendance a1 = new Attendance();
        a1.setStudent(student1);
        a1.setLabSession(session);
        a1.setStatus(AttendanceEnum.ABSENT);
        a1.setMarkedBy(assignedAssistant);
        a1.setMarkedAt(Instant.now().minusSeconds(60));

        Attendance a2 = new Attendance();
        a2.setStudent(student2);
        a2.setLabSession(session);
        a2.setStatus(AttendanceEnum.PRESENT);
        a2.setMarkedBy(assignedAssistant);
        a2.setMarkedAt(Instant.now().minusSeconds(60));

        MarkAttendanceRequestDto dto = new MarkAttendanceRequestDto(
                "LA-101",
                List.of(new AttendanceEntryRequestDto("1", AttendanceEnum.PRESENT, 0L)));

        when(labSessionRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(session));
        when(attendanceRepository.findByLabSessionIdWithDetails(100L)).thenReturn(List.of(a1, a2));
        when(labAssistantRepository.findBystaffId("LA-101")).thenReturn(assignedAssistant);

        SessionAttendanceResponseDto res = attendanceService.updateAttendance(100L, dto);

        assertEquals(2, res.getPresentCount());
        assertEquals(0, res.getAbsentCount());
        verify(attendanceRepository).saveAll(anyList());
    }

    @Test
    void updateAttendance_throwsNotFound_whenNotSubmittedYet() {
        MarkAttendanceRequestDto dto = new MarkAttendanceRequestDto(
                "LA-101",
                List.of(new AttendanceEntryRequestDto("1", AttendanceEnum.PRESENT, 0L)));

        when(labSessionRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(session));
        when(attendanceRepository.findByLabSessionIdWithDetails(100L)).thenReturn(List.of());

        assertThrows(ResourceNotFoundException.class, () -> attendanceService.updateAttendance(100L, dto));
    }

    @Test
    void getStudentAttendance_computesPerSubjectAndOverallPercentage() {
        Attendance a1 = new Attendance();
        a1.setLabSession(session);
        a1.setStudent(student1);
        a1.setStatus(AttendanceEnum.PRESENT);

        LabSession session2 = new LabSession();
        session2.setId(101L);
        session2.setProfessorSubject(session.getProfessorSubject());
        session2.setLab(session.getLab());
        Attendance a2 = new Attendance();
        a2.setLabSession(session2);
        a2.setStudent(student1);
        a2.setStatus(AttendanceEnum.ABSENT);

        when(studentRepository.findByRollNoWithDetails("1")).thenReturn(Optional.of(student1));
        when(attendanceRepository.findByStudentIdWithDetails(101L)).thenReturn(List.of(a1, a2));

        StudentAttendanceResponseDto res = attendanceService.getStudentAttendance("1", null);

        assertEquals(2, res.getTotalSessions());
        assertEquals(1, res.getPresentCount());
        assertEquals(50.0, res.getOverallPercentage());
        assertEquals(1, res.getSubjects().size());
        assertEquals("DBMS", res.getSubjects().get(0).getSubjectCode());
    }

    @Test
    void getBatchAttendanceSummary_returnsAllStudentsInBatch() {
        Attendance a1 = new Attendance();
        a1.setLabSession(session);
        a1.setStudent(student1);
        a1.setStatus(AttendanceEnum.PRESENT);

        when(batchRepository.findById(40L)).thenReturn(Optional.of(batch));
        when(experimentService.resolveSubjectByNameWithCodeFallback("DBMS")).thenReturn(subj);
        when(studentRepository.findByBatchIdWithDetails(40L)).thenReturn(List.of(student1, student2));
        when(attendanceRepository.findByBatchIdAndSubjectIdWithDetails(40L, 50L)).thenReturn(List.of(a1));

        BatchAttendanceSummaryResponseDto res = attendanceService.getBatchAttendanceSummary(40L, null, "DBMS");

        assertEquals("COMP-A1", res.getBatchName());
        assertEquals("DBMS", res.getSubjectCode());
        assertEquals(2, res.getStudents().size());
        assertEquals(100.0, res.getStudents().get(0).getPercentage());
        assertEquals(0.0, res.getStudents().get(1).getPercentage());
    }

    @Test
    void submitAttendance_throwsSessionModificationNotAllowed_whenFutureDate() {
        session.setSessionDate(java.time.LocalDate.now().plusDays(1));
        MarkAttendanceRequestDto dto = new MarkAttendanceRequestDto(
                "LA-101",
                List.of(new AttendanceEntryRequestDto("1", AttendanceEnum.PRESENT)));
        when(labSessionRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(session));

        assertThrows(SessionModificationNotAllowedException.class,
                () -> attendanceService.submitAttendance(100L, dto));
        verify(attendanceRepository, never()).saveAll(anyList());
    }

    @Test
    void getStudentAttendanceCalendar_returnsDaysInMonth() {
        java.time.LocalDate d1 = java.time.LocalDate.of(2026, 12, 10);
        session.setSessionDate(d1);
        Attendance a1 = new Attendance();
        a1.setLabSession(session);
        a1.setStudent(student1);
        a1.setStatus(AttendanceEnum.ABSENT);

        when(studentRepository.findByRollNoWithDetails("1")).thenReturn(Optional.of(student1));
        when(experimentService.resolveSubjectByNameWithCodeFallback("DBMS")).thenReturn(subj);
        when(attendanceRepository.findByStudentIdAndSubjectIdAndDateRange(
                101L, 50L, java.time.LocalDate.of(2026, 12, 1), java.time.LocalDate.of(2026, 12, 31)))
                .thenReturn(List.of(a1));

        List<AttendanceCalendarDayDto> res = attendanceService.getStudentAttendanceCalendar("1", "DBMS", "2026-12");

        assertEquals(1, res.size());
        assertEquals(d1, res.get(0).getDate());
        assertEquals(AttendanceEnum.ABSENT, res.get(0).getStatus());
    }

    @Test
    void getStudentAttendanceCalendar_throwsInvalidRequest_whenMonthBad() {
        when(studentRepository.findByRollNoWithDetails("1")).thenReturn(Optional.of(student1));
        when(experimentService.resolveSubjectByNameWithCodeFallback("DBMS")).thenReturn(subj);

        assertThrows(InvalidRequestException.class,
                () -> attendanceService.getStudentAttendanceCalendar("1", "DBMS", "12-2026"));
    }
}
