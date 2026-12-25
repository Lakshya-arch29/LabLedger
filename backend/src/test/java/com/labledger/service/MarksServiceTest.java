package com.labledger.service;

import com.labledger.dto.BulkMarkEntryDto;
import com.labledger.dto.BulkMarksRequestDto;
import com.labledger.dto.EnterMarkRequestDto;
import com.labledger.dto.ExperimentResponseDto;
import com.labledger.dto.MarkResponseDto;
import com.labledger.dto.MarksAuditLogResponseDto;
import com.labledger.dto.StudentExperimentMarkOverviewDto;
import com.labledger.entity.Batch;
import com.labledger.entity.Experiment;
import com.labledger.entity.LabAssistant;
import com.labledger.entity.Marks;
import com.labledger.entity.MarksAuditLog;
import com.labledger.entity.student;
import com.labledger.entity.subject;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.InvalidRequestException;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.exception.SessionModificationNotAllowedException;
import com.labledger.repository.BatchRepository;
import com.labledger.repository.ExperimentRepository;
import com.labledger.repository.LabAssistantRepository;
import com.labledger.repository.LabSessionRepository;
import com.labledger.repository.MarksAuditLogRepository;
import com.labledger.repository.MarksRepository;
import com.labledger.repository.StudentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MarksServiceTest {

    @Mock private MarksRepository marksRepository;
    @Mock private MarksAuditLogRepository marksAuditLogRepository;
    @Mock private ExperimentRepository experimentRepository;
    @Mock private StudentRepository studentRepository;
    @Mock private LabAssistantRepository labAssistantRepository;
    @Mock private BatchRepository batchRepository;
    @Mock private ExperimentService experimentService;
    @Mock private LabSessionRepository labSessionRepository;

    @InjectMocks
    private MarksService marksService;

    private subject subj;
    private Experiment experiment;
    private Batch batch;
    private student student1;
    private student student2;
    private LabAssistant assistant;

    @BeforeEach
    void setUp() {
        subj = new subject();
        subj.setId(1L);
        subj.setCode("DBMS");
        subj.setName("Database Management Systems");

        experiment = new Experiment();
        experiment.setId(10L);
        experiment.setSubject(subj);
        experiment.setExpNo((short) 1);
        experiment.setTitle("ER Diagram");
        experiment.setMaxMarks((short) 20);

        batch = new Batch();
        batch.setId(2L);
        batch.setName("COMP-A1");

        student1 = new student();
        student1.setId(100L);
        student1.setRollNo("23101");
        student1.setName("Aarav Sharma");
        student1.setBatch(batch);

        student2 = new student();
        student2.setId(101L);
        student2.setRollNo("23102");
        student2.setName("Diya Patel");
        student2.setBatch(batch);

        assistant = new LabAssistant();
        assistant.setId(5L);
        assistant.setStaffId("LA-101");
        assistant.setName("Ramesh");
    }

    @Test
    void enterOrUpdateMark_firstEntry_createsMarkAndAuditWithNullOldValue() {
        EnterMarkRequestDto dto = new EnterMarkRequestDto((short) 18, "LA-101");

        when(experimentRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(experiment));
        when(studentRepository.findByRollNoWithDetails("23101")).thenReturn(Optional.of(student1));
        when(labAssistantRepository.findBystaffId("LA-101")).thenReturn(assistant);
        when(labSessionRepository.existsForBatchSubjectAndAssistant(2L, 1L, 5L)).thenReturn(true);
        when(marksRepository.findByStudentIdAndExperimentIdWithDetails(100L, 10L)).thenReturn(Optional.empty());
        when(marksRepository.save(any(Marks.class))).thenAnswer(inv -> {
            Marks m = inv.getArgument(0);
            m.setId(500L);
            m.setEnteredAt(Instant.now());
            return m;
        });

        MarkResponseDto response = marksService.enterOrUpdateMark(10L, "23101", dto);

        assertEquals(500L, response.getId());
        assertEquals((short) 18, response.getMarksObtained());
        assertTrue(response.getEntered());
        assertEquals("LA-101", response.getEnteredByStaffId());

        ArgumentCaptor<MarksAuditLog> auditCaptor = ArgumentCaptor.forClass(MarksAuditLog.class);
        verify(marksAuditLogRepository).save(auditCaptor.capture());
        assertNull(auditCaptor.getValue().getOldValue());
        assertEquals((short) 18, auditCaptor.getValue().getNewValue());
    }

    @Test
    void enterOrUpdateMark_update_writesAuditWithOldAndNewValue() {
        EnterMarkRequestDto dto = new EnterMarkRequestDto((short) 19, "LA-101", 0L);

        Marks existing = new Marks();
        existing.setId(500L);
        existing.setStudent(student1);
        existing.setExperiment(experiment);
        existing.setMarksObtained((short) 15);
        existing.setEnteredBy(assistant);
        existing.setEnteredAt(Instant.now().minusSeconds(60));

        when(experimentRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(experiment));
        when(studentRepository.findByRollNoWithDetails("23101")).thenReturn(Optional.of(student1));
        when(labAssistantRepository.findBystaffId("LA-101")).thenReturn(assistant);
        when(labSessionRepository.existsForBatchSubjectAndAssistant(2L, 1L, 5L)).thenReturn(true);
        when(marksRepository.findByStudentIdAndExperimentIdWithDetails(100L, 10L)).thenReturn(Optional.of(existing));
        when(marksRepository.save(any(Marks.class))).thenAnswer(inv -> inv.getArgument(0));

        MarkResponseDto response = marksService.enterOrUpdateMark(10L, "23101", dto);

        assertEquals((short) 19, response.getMarksObtained());
        assertEquals("Marks updated successfully", response.getMessage());

        ArgumentCaptor<MarksAuditLog> auditCaptor = ArgumentCaptor.forClass(MarksAuditLog.class);
        verify(marksAuditLogRepository).save(auditCaptor.capture());
        assertEquals((short) 15, auditCaptor.getValue().getOldValue());
        assertEquals((short) 19, auditCaptor.getValue().getNewValue());
    }

    @Test
    void enterOrUpdateMark_unchanged_skipsAuditRow() {
        EnterMarkRequestDto dto = new EnterMarkRequestDto((short) 15, "LA-101", 0L);

        Marks existing = new Marks();
        existing.setId(500L);
        existing.setStudent(student1);
        existing.setExperiment(experiment);
        existing.setMarksObtained((short) 15);
        existing.setEnteredBy(assistant);
        existing.setEnteredAt(Instant.now());

        when(experimentRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(experiment));
        when(studentRepository.findByRollNoWithDetails("23101")).thenReturn(Optional.of(student1));
        when(labAssistantRepository.findBystaffId("LA-101")).thenReturn(assistant);
        when(labSessionRepository.existsForBatchSubjectAndAssistant(2L, 1L, 5L)).thenReturn(true);
        when(marksRepository.findByStudentIdAndExperimentIdWithDetails(100L, 10L)).thenReturn(Optional.of(existing));

        MarkResponseDto response = marksService.enterOrUpdateMark(10L, "23101", dto);

        assertEquals("Marks unchanged", response.getMessage());
        verify(marksRepository, never()).save(any());
        verifyNoInteractions(marksAuditLogRepository);
    }

    @Test
    void enterOrUpdateMark_throwsOptimisticLock_whenVersionMissingOrStale() {
        Marks existing = new Marks();
        existing.setId(500L);
        existing.setStudent(student1);
        existing.setExperiment(experiment);
        existing.setMarksObtained((short) 15);
        existing.setVersion(2L);

        when(experimentRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(experiment));
        when(studentRepository.findByRollNoWithDetails("23101")).thenReturn(Optional.of(student1));
        when(labAssistantRepository.findBystaffId("LA-101")).thenReturn(assistant);
        when(labSessionRepository.existsForBatchSubjectAndAssistant(2L, 1L, 5L)).thenReturn(true);
        when(marksRepository.findByStudentIdAndExperimentIdWithDetails(100L, 10L)).thenReturn(Optional.of(existing));

        assertThrows(jakarta.persistence.OptimisticLockException.class,
                () -> marksService.enterOrUpdateMark(10L, "23101", new EnterMarkRequestDto((short) 18, "LA-101")));
        assertThrows(jakarta.persistence.OptimisticLockException.class,
                () -> marksService.enterOrUpdateMark(10L, "23101", new EnterMarkRequestDto((short) 18, "LA-101", 1L)));
        verify(marksRepository, never()).save(any());
    }

    @Test
    void enterOrUpdateMark_throwsInvalidRequest_whenExceedsMaxMarks() {
        EnterMarkRequestDto dto = new EnterMarkRequestDto((short) 25, "LA-101");
        when(experimentRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(experiment));

        assertThrows(InvalidRequestException.class,
                () -> marksService.enterOrUpdateMark(10L, "23101", dto));
        verifyNoInteractions(marksRepository, marksAuditLogRepository);
    }

    @Test
    void bulkEnterMarks_success_savesAllMarksAndAuditLogs() {
        BulkMarksRequestDto dto = new BulkMarksRequestDto(
                "LA-101",
                null,
                "COMP-A1",
                List.of(
                        new BulkMarkEntryDto("23101", (short) 18),
                        new BulkMarkEntryDto("23102", (short) 16)
                )
        );

        when(experimentRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(experiment));
        when(labAssistantRepository.findBystaffId("LA-101")).thenReturn(assistant);
        when(batchRepository.findByName("COMP-A1")).thenReturn(Optional.of(batch));
        when(studentRepository.findByRollNoInWithDetails(any())).thenReturn(List.of(student1, student2));
        when(labSessionRepository.existsForBatchSubjectAndAssistant(2L, 1L, 5L)).thenReturn(true);
        when(marksRepository.findByExperimentIdAndStudentIdIn(eq(10L), anyList())).thenReturn(List.of());
        when(marksRepository.saveAll(anyList())).thenAnswer(inv -> {
            List<Marks> list = inv.getArgument(0);
            long id = 500L;
            for (Marks m : list) {
                m.setId(id++);
                m.setEnteredAt(Instant.now());
            }
            return list;
        });

        List<MarkResponseDto> responses = marksService.bulkEnterMarks(10L, dto);

        assertEquals(2, responses.size());
        assertEquals((short) 18, responses.get(0).getMarksObtained());
        assertEquals((short) 16, responses.get(1).getMarksObtained());
        verify(marksAuditLogRepository).saveAll(argThat(iterable -> {
            int count = 0;
            for (MarksAuditLog a : iterable) {
                assertNull(a.getOldValue());
                count++;
            }
            return count == 2;
        }));
    }

    @Test
    void bulkEnterMarks_throwsDuplicateResource_whenStudentAlreadyMarked() {
        BulkMarksRequestDto dto = new BulkMarksRequestDto(
                "LA-101", null, "COMP-A1",
                List.of(new BulkMarkEntryDto("23101", (short) 18))
        );
        Marks existing = new Marks();
        existing.setId(500L);
        existing.setStudent(student1);

        when(experimentRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(experiment));
        when(labAssistantRepository.findBystaffId("LA-101")).thenReturn(assistant);
        when(batchRepository.findByName("COMP-A1")).thenReturn(Optional.of(batch));
        when(studentRepository.findByRollNoInWithDetails(any())).thenReturn(List.of(student1));
        when(labSessionRepository.existsForBatchSubjectAndAssistant(2L, 1L, 5L)).thenReturn(true);
        when(marksRepository.findByExperimentIdAndStudentIdIn(eq(10L), anyList())).thenReturn(List.of(existing));

        assertThrows(DuplicateResourceException.class, () -> marksService.bulkEnterMarks(10L, dto));
        verify(marksRepository, never()).saveAll(any());
    }

    @Test
    void bulkEnterMarks_throwsInvalidRequest_onDuplicateRollNoInPayload() {
        BulkMarksRequestDto dto = new BulkMarksRequestDto(
                "LA-101", null, null,
                List.of(
                        new BulkMarkEntryDto("23101", (short) 18),
                        new BulkMarkEntryDto("23101", (short) 19)
                )
        );
        when(experimentRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(experiment));
        when(labAssistantRepository.findBystaffId("LA-101")).thenReturn(assistant);

        assertThrows(InvalidRequestException.class, () -> marksService.bulkEnterMarks(10L, dto));
    }

    @Test
    void enterOrUpdateMark_throwsAccessDenied_whenAssistantNotAssignedToSession() {
        EnterMarkRequestDto dto = new EnterMarkRequestDto((short) 18, "LA-101");

        when(experimentRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(experiment));
        when(studentRepository.findByRollNoWithDetails("23101")).thenReturn(Optional.of(student1));
        when(labAssistantRepository.findBystaffId("LA-101")).thenReturn(assistant);
        when(labSessionRepository.existsForBatchSubjectAndAssistant(2L, 1L, 5L)).thenReturn(false);

        assertThrows(AccessDeniedException.class,
                () -> marksService.enterOrUpdateMark(10L, "23101", dto));
        verifyNoInteractions(marksRepository, marksAuditLogRepository);
    }

    @Test
    void bulkEnterMarks_throwsAccessDenied_whenAssistantNotAssignedToSession() {
        BulkMarksRequestDto dto = new BulkMarksRequestDto(
                "LA-101", null, "COMP-A1",
                List.of(new BulkMarkEntryDto("23101", (short) 18))
        );

        when(experimentRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(experiment));
        when(labAssistantRepository.findBystaffId("LA-101")).thenReturn(assistant);
        when(batchRepository.findByName("COMP-A1")).thenReturn(Optional.of(batch));
        when(studentRepository.findByRollNoInWithDetails(any())).thenReturn(List.of(student1));
        when(labSessionRepository.existsForBatchSubjectAndAssistant(2L, 1L, 5L)).thenReturn(false);

        assertThrows(AccessDeniedException.class,
                () -> marksService.bulkEnterMarks(10L, dto));
        verifyNoInteractions(marksRepository, marksAuditLogRepository);
    }

    @Test
    void getExperimentMarksByBatch_includesBothEnteredAndUnenteredStudents() {
        Marks m1 = new Marks();
        m1.setId(500L);
        m1.setStudent(student1);
        m1.setExperiment(experiment);
        m1.setMarksObtained((short) 18);
        m1.setEnteredBy(assistant);
        m1.setEnteredAt(Instant.now());

        when(experimentRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(experiment));
        when(batchRepository.findByName("COMP-A1")).thenReturn(Optional.of(batch));
        when(studentRepository.findByBatchIdWithDetails(2L)).thenReturn(List.of(student1, student2));
        when(marksRepository.findByExperimentIdAndBatchIdWithDetails(10L, 2L)).thenReturn(List.of(m1));

        List<MarkResponseDto> result = marksService.getExperimentMarksByBatch(10L, null, "COMP-A1");

        assertEquals(2, result.size());
        assertTrue(result.get(0).getEntered());
        assertEquals((short) 18, result.get(0).getMarksObtained());
        assertFalse(result.get(1).getEntered());
        assertNull(result.get(1).getMarksObtained());
        assertEquals("23102", result.get(1).getRollNo());
    }

    @Test
    void getStudentMarks_withSubjectFilter_returnsFilteredMarks() {
        Marks m1 = new Marks();
        m1.setId(500L);
        m1.setStudent(student1);
        m1.setExperiment(experiment);
        m1.setMarksObtained((short) 18);
        m1.setEnteredBy(assistant);
        m1.setEnteredAt(Instant.now());

        when(studentRepository.findByRollNoWithDetails("23101")).thenReturn(Optional.of(student1));
        when(experimentService.resolveSubjectByNameWithCodeFallback("DBMS")).thenReturn(subj);
        when(marksRepository.findByStudentIdAndSubjectIdWithDetails(100L, 1L)).thenReturn(List.of(m1));

        List<MarkResponseDto> result = marksService.getStudentMarks("23101", "DBMS");
        assertEquals(1, result.size());
        assertEquals("DBMS", result.get(0).getSubjectCode());
    }

    @Test
    void getMarkHistory_returnsChronologicalAuditTrail() {
        Marks m1 = new Marks();
        m1.setId(500L);
        m1.setStudent(student1);
        m1.setExperiment(experiment);

        MarksAuditLog a1 = new MarksAuditLog();
        a1.setId(1L);
        a1.setMarks(m1);
        a1.setOldValue(null);
        a1.setNewValue((short) 15);
        a1.setChangedBy(assistant);
        a1.setChangedAt(Instant.now().minusSeconds(30));

        MarksAuditLog a2 = new MarksAuditLog();
        a2.setId(2L);
        a2.setMarks(m1);
        a2.setOldValue((short) 15);
        a2.setNewValue((short) 19);
        a2.setChangedBy(assistant);
        a2.setChangedAt(Instant.now());

        when(marksRepository.existsById(500L)).thenReturn(true);
        when(marksAuditLogRepository.findByMarksIdWithDetailsOrderByChangedAtAsc(500L)).thenReturn(List.of(a1, a2));

        List<MarksAuditLogResponseDto> history = marksService.getMarkHistory(500L);
        assertEquals(2, history.size());
        assertNull(history.get(0).getOldValue());
        assertEquals((short) 15, history.get(0).getNewValue());
        assertEquals((short) 15, history.get(1).getOldValue());
        assertEquals((short) 19, history.get(1).getNewValue());
    }

    @Test
    void getMarkHistory_throwsNotFound_whenMissing() {
        when(marksRepository.existsById(999L)).thenReturn(false);
        assertThrows(ResourceNotFoundException.class, () -> marksService.getMarkHistory(999L));
    }

    @Test
    void getRemainingExperiments_withSubjectFilter_returnsRemaining() {
        ExperimentResponseDto expDto = ExperimentResponseDto.builder()
                .id(10L)
                .subjectCode("DBMS")
                .expNo((short) 1)
                .title("ER Diagram")
                .build();

        when(studentRepository.findByRollNoWithDetails("23101")).thenReturn(Optional.of(student1));
        when(experimentService.resolveSubjectByNameWithCodeFallback("DBMS")).thenReturn(subj);
        when(experimentRepository.findRemainingByStudentIdAndSubjectId(100L, 1L, 2L)).thenReturn(List.of(experiment));
        when(experimentService.entityToResponse(experiment, "Remaining experiment")).thenReturn(expDto);

        List<ExperimentResponseDto> result = marksService.getRemainingExperiments("23101", "DBMS");
        assertEquals(1, result.size());
        assertEquals("ER Diagram", result.get(0).getTitle());
    }

    @Test
    void getRemainingExperiments_withoutSubjectFilter_scopesToStudentBatchSessions() {
        when(studentRepository.findByRollNoWithDetails("23101")).thenReturn(Optional.of(student1));
        when(experimentRepository.findRemainingByStudentId(100L, 2L)).thenReturn(List.of());

        List<ExperimentResponseDto> result = marksService.getRemainingExperiments("23101", null);
        assertTrue(result.isEmpty());
        verify(experimentRepository).findRemainingByStudentId(100L, 2L);
    }

    @Test
    void enterOrUpdateMark_throwsSessionModificationNotAllowed_whenFutureSession() {
        EnterMarkRequestDto dto = new EnterMarkRequestDto((short) 15, "LA-101");
        when(experimentRepository.findByIdWithDetails(10L)).thenReturn(Optional.of(experiment));
        when(studentRepository.findByRollNoWithDetails("23101")).thenReturn(Optional.of(student1));
        when(labAssistantRepository.findBystaffId("LA-101")).thenReturn(assistant);
        when(labSessionRepository.existsForBatchSubjectAndAssistant(2L, 1L, 5L)).thenReturn(true);
        when(labSessionRepository.findEarliestSessionDateForBatchAndExperiment(2L, 10L))
                .thenReturn(java.time.LocalDate.now().plusDays(2));

        assertThrows(SessionModificationNotAllowedException.class,
                () -> marksService.enterOrUpdateMark(10L, "23101", dto));
        verify(marksRepository, never()).save(any());
    }

    @Test
    void getStudentMarksOverview_returnsStandingAndScheduledDateAndNullWhenUnscheduled() {
        Experiment exp2 = new Experiment();
        exp2.setId(11L);
        exp2.setSubject(subj);
        exp2.setExpNo((short) 2);
        exp2.setTitle("SQL Joins");
        exp2.setMaxMarks((short) 20);

        Experiment exp3 = new Experiment();
        exp3.setId(12L);
        exp3.setSubject(subj);
        exp3.setExpNo((short) 3);
        exp3.setTitle("Deadlocks");
        exp3.setMaxMarks((short) 20);

        Marks m1 = new Marks();
        m1.setId(500L);
        m1.setStudent(student1);
        m1.setExperiment(experiment);
        m1.setMarksObtained((short) 19);
        m1.setVersion(0L);

        java.time.LocalDate schedDate = java.time.LocalDate.now().plusDays(3);

        when(studentRepository.findByRollNoWithDetails("23101")).thenReturn(Optional.of(student1));
        when(experimentService.resolveSubjectByNameWithCodeFallback("DBMS")).thenReturn(subj);
        when(experimentRepository.findBySubjectIdWithDetails(1L)).thenReturn(List.of(experiment, exp2, exp3));
        when(marksRepository.findByStudentIdAndSubjectIdWithDetails(100L, 1L)).thenReturn(List.of(m1));
        when(marksRepository.findBatchMarksSummaryForSubject(1L, 2L))
                .thenReturn(java.util.Collections.singletonList(new Object[]{10L, 2L, 17.0}));
        when(labSessionRepository.findEarliestSessionDatesByBatchAndSubject(2L, 1L))
                .thenReturn(java.util.Collections.singletonList(new Object[]{11L, schedDate}));

        List<StudentExperimentMarkOverviewDto> res = marksService.getStudentMarksOverview("23101", "DBMS");

        assertEquals(3, res.size());
        assertEquals("AHEAD", res.get(0).getStanding());
        assertEquals((short) 19, res.get(0).getMarksObtained());
        assertEquals(17.0, res.get(0).getBatchAverage());

        assertNull(res.get(1).getMarksObtained());
        assertEquals(schedDate, res.get(1).getScheduledDate());
        assertNull(res.get(1).getStanding());

        assertNull(res.get(2).getMarksObtained());
        assertNull(res.get(2).getScheduledDate());
        assertNull(res.get(2).getStanding());
    }
}
