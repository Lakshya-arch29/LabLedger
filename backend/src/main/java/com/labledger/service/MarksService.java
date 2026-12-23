package com.labledger.service;

import com.labledger.dto.BulkMarkEntryDto;
import com.labledger.dto.BulkMarksRequestDto;
import com.labledger.dto.EnterMarkRequestDto;
import com.labledger.dto.ExperimentResponseDto;
import com.labledger.dto.MarkResponseDto;
import com.labledger.dto.MarksAuditLogResponseDto;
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
import com.labledger.repository.BatchRepository;
import com.labledger.repository.ExperimentRepository;
import com.labledger.repository.LabAssistantRepository;
import com.labledger.repository.LabSessionRepository;
import com.labledger.repository.MarksAuditLogRepository;
import com.labledger.repository.MarksRepository;
import com.labledger.repository.StudentRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Service
public class MarksService {

    private final MarksRepository marksRepository;
    private final MarksAuditLogRepository marksAuditLogRepository;
    private final ExperimentRepository experimentRepository;
    private final StudentRepository studentRepository;
    private final LabAssistantRepository labAssistantRepository;
    private final BatchRepository batchRepository;
    private final ExperimentService experimentService;
    private final LabSessionRepository labSessionRepository;
 
    public MarksService(MarksRepository marksRepository,
                        MarksAuditLogRepository marksAuditLogRepository,
                        ExperimentRepository experimentRepository,
                        StudentRepository studentRepository,
                        LabAssistantRepository labAssistantRepository,
                        BatchRepository batchRepository,
                        ExperimentService experimentService,
                    LabSessionRepository labSessionRepository) {
        this.marksRepository = marksRepository;
        this.marksAuditLogRepository = marksAuditLogRepository;
        this.experimentRepository = experimentRepository;
        this.studentRepository = studentRepository;
        this.labAssistantRepository = labAssistantRepository;
        this.batchRepository = batchRepository;
        this.experimentService = experimentService;
        this.labSessionRepository = labSessionRepository;
    }

    @Transactional
    public MarkResponseDto enterOrUpdateMark(Long experimentId, String rollNo, EnterMarkRequestDto dto) {
        Experiment experiment = findExperimentOrThrow(experimentId);
        validateMarksRange(dto.getMarksObtained(), experiment.getMaxMarks());

        student foundStudent = findStudentByRollNoOrThrow(rollNo);
        LabAssistant assistant = resolveAssistant(dto.getStaffId());
        assertAssistantAssignedToBatchSubject(foundStudent.getBatch(), experiment.getSubject(), assistant);
       
        Optional<Marks> existingOpt = marksRepository.findByStudentIdAndExperimentIdWithDetails(
                foundStudent.getId(), experiment.getId()
        );

        if (existingOpt.isEmpty()) {
            Marks newMark = new Marks();
            newMark.setStudent(foundStudent);
            newMark.setExperiment(experiment);
            newMark.setMarksObtained(dto.getMarksObtained());
            newMark.setEnteredBy(assistant);
            Marks saved = marksRepository.save(newMark);

            recordAudit(saved, null, dto.getMarksObtained(), assistant);
            return entityToResponse(saved, "Marks entered successfully");
        }

        Marks existing = existingOpt.get();
        OptimisticLockValidator.assertVersionMatches(
                "Mark for roll " + foundStudent.getRollNo(), dto.getVersion(), existing.getVersion()
        );
        Short oldValue = existing.getMarksObtained();
        Short newValue = dto.getMarksObtained();

        if (oldValue.equals(newValue)) {
            return entityToResponse(existing, "Marks unchanged");
        }

        existing.setMarksObtained(newValue);
        existing.setEnteredBy(assistant);
        existing.setEnteredAt(Instant.now());
        Marks updated = marksRepository.save(existing);

        recordAudit(updated, oldValue, newValue, assistant);
        return entityToResponse(updated, "Marks updated successfully");
    }

    @Transactional
    public List<MarkResponseDto> bulkEnterMarks(Long experimentId, BulkMarksRequestDto dto) {
        Experiment experiment = findExperimentOrThrow(experimentId);
        LabAssistant assistant = resolveAssistant(dto.getStaffId());

        Batch expectedBatch = null;
        if (dto.getBatchId() != null || (dto.getBatchName() != null && !dto.getBatchName().isBlank())) {
            expectedBatch = resolveBatch(dto.getBatchId(), dto.getBatchName());
        }

        Set<String> uniqueRollNos = new LinkedHashSet<>();
        for (BulkMarkEntryDto entry : dto.getEntries()) {
            String normalizedRollNo = entry.getRollNo().trim();
            if (!uniqueRollNos.add(normalizedRollNo)) {
                throw new InvalidRequestException("Duplicate rollNo in bulk request: " + normalizedRollNo);
            }
            validateMarksRange(entry.getMarksObtained(), experiment.getMaxMarks());
        }

        List<student> foundStudents = studentRepository.findByRollNoInWithDetails(uniqueRollNos);
        Map<String, student> studentByRollNo = new HashMap<>();
        for (student s : foundStudents) {
            studentByRollNo.put(s.getRollNo(), s);
        }

        List<Long> studentIds = new ArrayList<>();
        Set<Long> verifiedBatchIds = new HashSet<>();
        for (String rollNo : uniqueRollNos) {
            student s = studentByRollNo.get(rollNo);
            if (s == null) {
                throw new ResourceNotFoundException("Student with Roll No. " + rollNo + " does not exist");
            }
            if (expectedBatch != null && !s.getBatch().getId().equals(expectedBatch.getId())) {
                throw new InvalidRequestException(
                        "Student " + rollNo + " belongs to batch " + s.getBatch().getName()
                                + ", not " + expectedBatch.getName()
                );
            }
            if (verifiedBatchIds.add(s.getBatch().getId())) {
                assertAssistantAssignedToBatchSubject(s.getBatch(), experiment.getSubject(), assistant);
            }
            studentIds.add(s.getId());
        }

        List<Marks> existingMarks = marksRepository.findByExperimentIdAndStudentIdIn(experiment.getId(), studentIds);
        if (!existingMarks.isEmpty()) {
            List<String> alreadyMarkedRolls = existingMarks.stream()
                    .map(m -> m.getStudent().getRollNo())
                    .toList();
            throw new DuplicateResourceException(
                    "Bulk POST is for initial marking only; marks already exist for rollNo(s): "
                            + String.join(", ", alreadyMarkedRolls) + ". Use PUT to update."
            );
        }

        List<Marks> toSave = new ArrayList<>();
        for (BulkMarkEntryDto entry : dto.getEntries()) {
            student s = studentByRollNo.get(entry.getRollNo().trim());
            Marks mark = new Marks();
            mark.setStudent(s);
            mark.setExperiment(experiment);
            mark.setMarksObtained(entry.getMarksObtained());
            mark.setEnteredBy(assistant);
            toSave.add(mark);
        }

        List<Marks> savedMarks = marksRepository.saveAll(toSave);
        List<MarksAuditLog> auditRows = new ArrayList<>();
        for (Marks saved : savedMarks) {
            MarksAuditLog audit = new MarksAuditLog();
            audit.setMarks(saved);
            audit.setOldValue(null);
            audit.setNewValue(saved.getMarksObtained());
            audit.setChangedBy(assistant);
            auditRows.add(audit);
        }
        marksAuditLogRepository.saveAll(auditRows);

        return savedMarks.stream()
                .map(m -> entityToResponse(m, "Marks entered successfully"))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MarkResponseDto> getStudentMarks(String rollNo, String subjectName) {
        student foundStudent = findStudentByRollNoOrThrow(rollNo);

        List<Marks> marksList;
        if (subjectName != null && !subjectName.isBlank()) {
            subject subj = experimentService.resolveSubjectByNameWithCodeFallback(subjectName);
            marksList = marksRepository.findByStudentIdAndSubjectIdWithDetails(foundStudent.getId(), subj.getId());
        } else {
            marksList = marksRepository.findByStudentIdWithDetails(foundStudent.getId());
        }

        return marksList.stream()
                .map(m -> entityToResponse(m, "Student mark fetched"))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MarkResponseDto> getExperimentMarksByBatch(Long experimentId, Long batchId, String batchName) {
        Experiment experiment = findExperimentOrThrow(experimentId);
        Batch batch = resolveBatch(batchId, batchName);

        List<student> batchStudents = studentRepository.findByBatchIdWithDetails(batch.getId());
        List<Marks> existingMarks = marksRepository.findByExperimentIdAndBatchIdWithDetails(experiment.getId(), batch.getId());

        Map<Long, Marks> marksByStudentId = new HashMap<>();
        for (Marks m : existingMarks) {
            marksByStudentId.put(m.getStudent().getId(), m);
        }

        List<MarkResponseDto> result = new ArrayList<>();
        for (student s : batchStudents) {
            Marks mark = marksByStudentId.get(s.getId());
            if (mark != null) {
                result.add(entityToResponse(mark, "Marks entered"));
            } else {
                result.add(unenteredResponse(s, experiment));
            }
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<MarksAuditLogResponseDto> getMarkHistory(Long marksId) {
        if (!marksRepository.existsById(marksId)) {
            throw new ResourceNotFoundException("Marks record not found with id: " + marksId);
        }

        return marksAuditLogRepository.findByMarksIdWithDetailsOrderByChangedAtAsc(marksId)
                .stream()
                .map(this::auditToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ExperimentResponseDto> getRemainingExperiments(String rollNo, String subjectName) {
        student foundStudent = findStudentByRollNoOrThrow(rollNo);
        Long batchId = foundStudent.getBatch().getId();

        List<Experiment> remaining;
        if (subjectName != null && !subjectName.isBlank()) {
            subject subj = experimentService.resolveSubjectByNameWithCodeFallback(subjectName);
            remaining = experimentRepository.findRemainingByStudentIdAndSubjectId(
                    foundStudent.getId(), subj.getId(), batchId
            );
        } else {
            remaining = experimentRepository.findRemainingByStudentId(foundStudent.getId(), batchId);
        }

        return remaining.stream()
                .map(exp -> experimentService.entityToResponse(exp, "Remaining experiment"))
                .toList();
    }

    private Experiment findExperimentOrThrow(Long experimentId) {
        return experimentRepository.findByIdWithDetails(experimentId)
                .orElseThrow(() -> new ResourceNotFoundException("Experiment not found with id: " + experimentId));
    }

    private student findStudentByRollNoOrThrow(String rollNo) {
        String normalizedRollNo = rollNo.trim();
        return studentRepository.findByRollNoWithDetails(normalizedRollNo)
                .orElseThrow(() -> new ResourceNotFoundException("Student with Roll No. " + normalizedRollNo + " does not exist"));
    }

    private Batch resolveBatch(Long batchId, String batchName) {
        if (batchId != null && batchName != null && !batchName.isBlank()) {
            Batch byId = batchRepository.findById(batchId)
                    .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + batchId));
            if (!byId.getName().equalsIgnoreCase(batchName.trim())) {
                throw new InvalidRequestException("batchId and batchName refer to different batches");
            }
            return byId;
        }
        if (batchId != null) {
            return batchRepository.findById(batchId)
                    .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + batchId));
        }
        if (batchName != null && !batchName.isBlank()) {
            String normalized = batchName.trim();
            return batchRepository.findByName(normalized)
                    .orElseThrow(() -> new ResourceNotFoundException("Batch not found: " + normalized));
        }
        throw new InvalidRequestException("Either batchId or batchName is required");
    }

    private void validateMarksRange(Short marksObtained, Short maxMarks) {
        if (marksObtained < 0 || marksObtained > maxMarks) {
            throw new InvalidRequestException(
                    "Marks obtained (" + marksObtained + ") must be between 0 and max_marks (" + maxMarks + ")"
            );
        }
    }

    private void assertAssistantAssignedToBatchSubject(Batch batch, subject subj, LabAssistant assistant) {
        boolean assigned = labSessionRepository.existsForBatchSubjectAndAssistant(
                batch.getId(), subj.getId(), assistant.getId()
        );
        if (!assigned) {
            throw new AccessDeniedException(
                    "You are not assigned to any lab session for batch "
                            + batch.getName() + " and subject " + subj.getCode()
            );
        }
    }

    private LabAssistant resolveAssistant(String staffId) {
        String normalizedStaffId = staffId.trim();
        LabAssistant assistant = labAssistantRepository.findBystaffId(normalizedStaffId);
        if (assistant == null) {
            throw new ResourceNotFoundException("Lab assistant not found with staffId: " + normalizedStaffId);
        }
        return assistant;
    }

    private void recordAudit(Marks marks, Short oldValue, Short newValue, LabAssistant changedBy) {
        MarksAuditLog audit = new MarksAuditLog();
        audit.setMarks(marks);
        audit.setOldValue(oldValue);
        audit.setNewValue(newValue);
        audit.setChangedBy(changedBy);
        marksAuditLogRepository.save(audit);
    }

    private MarkResponseDto entityToResponse(Marks marks, String message) {
        student s = marks.getStudent();
        Experiment exp = marks.getExperiment();
        subject subj = exp.getSubject();
        LabAssistant assistant = marks.getEnteredBy();

        return MarkResponseDto.builder()
                .id(marks.getId())
                .studentId(s.getId())
                .rollNo(s.getRollNo())
                .studentName(s.getName())
                .batchName(s.getBatch().getName())
                .experimentId(exp.getId())
                .expNo(exp.getExpNo())
                .experimentTitle(exp.getTitle())
                .subjectCode(subj.getCode())
                .subjectName(subj.getName())
                .maxMarks(exp.getMaxMarks())
                .marksObtained(marks.getMarksObtained())
                .entered(true)
                .enteredByStaffId(assistant.getStaffId())
                .enteredByName(assistant.getName())
                .enteredAt(marks.getEnteredAt())
                .version(marks.getVersion())
                .message(message)
                .build();
    }

    private MarkResponseDto unenteredResponse(student s, Experiment exp) {
        subject subj = exp.getSubject();
        return MarkResponseDto.builder()
                .id(null)
                .studentId(s.getId())
                .rollNo(s.getRollNo())
                .studentName(s.getName())
                .batchName(s.getBatch().getName())
                .experimentId(exp.getId())
                .expNo(exp.getExpNo())
                .experimentTitle(exp.getTitle())
                .subjectCode(subj.getCode())
                .subjectName(subj.getName())
                .maxMarks(exp.getMaxMarks())
                .marksObtained(null)
                .entered(false)
                .enteredByStaffId(null)
                .enteredByName(null)
                .enteredAt(null)
                .version(null)
                .message("Not entered yet")
                .build();
    }

    private MarksAuditLogResponseDto auditToResponse(MarksAuditLog audit) {
        Marks marks = audit.getMarks();
        student s = marks.getStudent();
        Experiment exp = marks.getExperiment();
        subject subj = exp.getSubject();
        LabAssistant assistant = audit.getChangedBy();

        return MarksAuditLogResponseDto.builder()
                .id(audit.getId())
                .marksId(marks.getId())
                .rollNo(s.getRollNo())
                .studentName(s.getName())
                .experimentId(exp.getId())
                .expNo(exp.getExpNo())
                .experimentTitle(exp.getTitle())
                .subjectCode(subj.getCode())
                .subjectName(subj.getName())
                .oldValue(audit.getOldValue())
                .newValue(audit.getNewValue())
                .changedByStaffId(assistant.getStaffId())
                .changedByName(assistant.getName())
                .changedAt(audit.getChangedAt())
                .build();
    }
}
