package com.labledger.service;

import com.labledger.dto.CreateExperimentRequestDto;
import com.labledger.dto.ExperimentResponseDto;
import com.labledger.dto.UpdateExperimentRequestDto;
import com.labledger.entity.Experiment;
import com.labledger.entity.subject;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.InvalidRequestException;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.repository.ExperimentRepository;
import com.labledger.repository.MarksRepository;
import com.labledger.repository.SubjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ExperimentServiceTest {

    @Mock private ExperimentRepository experimentRepository;
    @Mock private SubjectRepository subjectRepository;
    @Mock private MarksRepository marksRepository;

    @InjectMocks
    private ExperimentService experimentService;

    private subject subj;

    @BeforeEach
    void setUp() {
        subj = new subject();
        subj.setId(10L);
        subj.setCode("DBMS");
        subj.setName("Database Management Systems");
    }

    @Test
    void addExperiment_success_bySubjectName() {
        CreateExperimentRequestDto dto = new CreateExperimentRequestDto((short) 1, "ER Diagram", (short) 20);

        when(subjectRepository.findAllByNameIgnoreCase("Database Management Systems")).thenReturn(List.of(subj));
        when(experimentRepository.existsBySubjectIdAndExpNo(10L, (short) 1)).thenReturn(false);
        when(experimentRepository.save(any(Experiment.class))).thenAnswer(inv -> {
            Experiment e = inv.getArgument(0);
            e.setId(100L);
            return e;
        });

        ExperimentResponseDto response = experimentService.addExperiment("Database Management Systems", dto);

        assertEquals(100L, response.getId());
        assertEquals("Database Management Systems", response.getSubjectName());
        assertEquals("DBMS", response.getSubjectCode());
        assertEquals((short) 1, response.getExpNo());
        assertEquals("ER Diagram", response.getTitle());
        assertEquals((short) 20, response.getMaxMarks());
    }

    @Test
    void addExperiment_success_withSubjectCodeFallback() {
        CreateExperimentRequestDto dto = new CreateExperimentRequestDto((short) 2, "SQL Joins", (short) 25);

        when(subjectRepository.findAllByNameIgnoreCase("DBMS")).thenReturn(List.of());
        when(subjectRepository.findByCodeIgnoreCase("DBMS")).thenReturn(Optional.of(subj));
        when(experimentRepository.existsBySubjectIdAndExpNo(10L, (short) 2)).thenReturn(false);
        when(experimentRepository.save(any(Experiment.class))).thenAnswer(inv -> {
            Experiment e = inv.getArgument(0);
            e.setId(101L);
            return e;
        });

        ExperimentResponseDto response = experimentService.addExperiment("DBMS", dto);
        assertEquals(101L, response.getId());
        assertEquals("DBMS", response.getSubjectCode());
    }

    @Test
    void addExperiment_throwsDuplicate_whenExpNoAlreadyExists() {
        CreateExperimentRequestDto dto = new CreateExperimentRequestDto((short) 1, "ER Diagram", (short) 20);

        when(subjectRepository.findAllByNameIgnoreCase("Database Management Systems")).thenReturn(List.of(subj));
        when(experimentRepository.existsBySubjectIdAndExpNo(10L, (short) 1)).thenReturn(true);

        assertThrows(DuplicateResourceException.class,
                () -> experimentService.addExperiment("Database Management Systems", dto));
        verify(experimentRepository, never()).save(any());
    }

    @Test
    void addExperiment_throwsInvalidRequest_whenMultipleSubjectsMatchName() {
        subject subj2 = new subject();
        subj2.setId(11L);
        subj2.setCode("DBMS-ADV");
        subj2.setName("Database Management Systems");

        CreateExperimentRequestDto dto = new CreateExperimentRequestDto((short) 1, "ER Diagram", (short) 20);
        when(subjectRepository.findAllByNameIgnoreCase("Database Management Systems")).thenReturn(List.of(subj, subj2));

        assertThrows(InvalidRequestException.class,
                () -> experimentService.addExperiment("Database Management Systems", dto));
    }

    @Test
    void getExperimentsBySubject_throwsNotFound_whenSubjectMissing() {
        when(subjectRepository.findAllByNameIgnoreCase("Unknown")).thenReturn(List.of());
        when(subjectRepository.findByCodeIgnoreCase("Unknown")).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> experimentService.getExperimentsBySubject("Unknown"));
    }

    @Test
    void updateExperiment_success_beforeMarksExist() {
        Experiment existing = new Experiment();
        existing.setId(50L);
        existing.setSubject(subj);
        existing.setExpNo((short) 1);
        existing.setTitle("Old Title");
        existing.setMaxMarks((short) 20);

        UpdateExperimentRequestDto dto = new UpdateExperimentRequestDto((short) 1, "Updated Title", (short) 30, 0L);

        when(experimentRepository.findByIdWithDetails(50L)).thenReturn(Optional.of(existing));
        when(marksRepository.existsByExperimentId(50L)).thenReturn(false);
        when(experimentRepository.existsBySubjectIdAndExpNoAndIdNot(10L, (short) 1, 50L)).thenReturn(false);
        when(experimentRepository.save(any(Experiment.class))).thenAnswer(inv -> inv.getArgument(0));

        ExperimentResponseDto response = experimentService.updateExperiment(50L, dto);

        assertEquals("Updated Title", response.getTitle());
        assertEquals((short) 30, response.getMaxMarks());
    }

    @Test
    void updateExperiment_throwsIllegalState_whenMarksAlreadyExist() {
        Experiment existing = new Experiment();
        existing.setId(50L);
        existing.setSubject(subj);
        existing.setExpNo((short) 1);
        existing.setTitle("Old Title");
        existing.setMaxMarks((short) 20);

        UpdateExperimentRequestDto dto = new UpdateExperimentRequestDto((short) 1, "Updated Title", (short) 30, 0L);

        when(experimentRepository.findByIdWithDetails(50L)).thenReturn(Optional.of(existing));
        when(marksRepository.existsByExperimentId(50L)).thenReturn(true);

        assertThrows(IllegalStateException.class, () -> experimentService.updateExperiment(50L, dto));
        verify(experimentRepository, never()).save(any());
    }
}
