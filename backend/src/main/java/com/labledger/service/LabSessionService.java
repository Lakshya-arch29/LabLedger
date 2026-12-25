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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Service
public class LabSessionService {

    private final LabSessionRepository labSessionRepository;
    private final ProfessorRepository professorRepository;
    private final LabRespository labRespository;
    private final ProfessorSubjectRepository professorSubjectRepository;
    private final BatchRepository batchRepository;
    private final SubjectRepository subjectRepository;
    private final StudentRepository studentRepository;
    private final AttendanceRepository attendanceRepository;
    private final ExperimentRepository experimentRepository;

    public LabSessionService(LabSessionRepository labSessionRepository,
                             ProfessorRepository professorRepository,
                             LabRespository labRespository,
                             ProfessorSubjectRepository professorSubjectRepository,
                             BatchRepository batchRepository,
                             SubjectRepository subjectRepository,
                             StudentRepository studentRepository,
                             AttendanceRepository attendanceRepository,
                             ExperimentRepository experimentRepository) {
        this.labSessionRepository = labSessionRepository;
        this.professorRepository = professorRepository;
        this.labRespository = labRespository;
        this.professorSubjectRepository = professorSubjectRepository;
        this.batchRepository = batchRepository;
        this.subjectRepository = subjectRepository;
        this.studentRepository = studentRepository;
        this.attendanceRepository = attendanceRepository;
        this.experimentRepository = experimentRepository;
    }

    @Transactional
    public CreateLabSessionResponseDto createSession(CreateLabSessionRequestDto dto) {
        LabSession session = new LabSession();
        applySessionDetails(
                session,
                dto.getFaculty_id(),
                dto.getLabId(),
                dto.getLab_name(),
                dto.getBatch_name(),
                dto.getSubject_name(),
                dto.getExperimentId(),
                dto.getSessionDate(),
                dto.getStartTime(),
                dto.getEndTime(),
                null
        );

        LabSession saved = labSessionRepository.save(session);
        return entityToResponse(saved, "Lab session created successfully");
    }

    @Transactional(readOnly = true)
    public List<CreateLabSessionResponseDto> getSessions(Long labId, Long batchId, LocalDate date) {
        return labSessionRepository.findAllFiltered(labId, batchId, date)
                .stream()
                .map(session -> entityToResponse(session, "Lab session fetched"))
                .toList();
    }

    @Transactional(readOnly = true)
    public CreateLabSessionResponseDto getSessionById(Long id) {
        LabSession session = labSessionRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lab session not found with id: " + id));
        return entityToResponse(session, "Lab session fetched");
    }

    @Transactional
    public CreateLabSessionResponseDto updateSession(Long id, UpdateLabSessionRequestDto dto) {
        LabSession existing = labSessionRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lab session not found with id: " + id));

        ensureAttendanceNotMarked(id, "update");

        OptimisticLockValidator.assertVersionMatches(
                "Lab session #" + id, dto.getVersion(), existing.getVersion()
        );

        applySessionDetails(
                existing,
                dto.getFaculty_id(),
                dto.getLabId(),
                dto.getLab_name(),
                dto.getBatch_name(),
                dto.getSubject_name(),
                dto.getExperimentId(),
                dto.getSessionDate(),
                dto.getStartTime(),
                dto.getEndTime(),
                id
        );

        LabSession updated = labSessionRepository.save(existing);
        return entityToResponse(updated, "Lab session updated successfully");
    }

    @Transactional
    public void deleteSession(Long id) {
        LabSession existing = labSessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lab session not found with id: " + id));

        ensureAttendanceNotMarked(id, "delete");

        labSessionRepository.delete(existing);
    }

    @Transactional(readOnly = true)
    public List<CreateLabSessionResponseDto> getSessionsByStudentRollNo(String rollNo) {
        student foundStudent = studentRepository.findByRollNoWithDetails(rollNo.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Student with Roll No. " + rollNo + " does not exist"));

        return labSessionRepository.findByBatchIdWithDetails(foundStudent.getBatch().getId())
                .stream()
                .map(session -> entityToResponse(session, "Student lab session fetched"))
                .toList();
    }

    private void applySessionDetails(LabSession target,
                                     String facultyId,
                                     Long labId,
                                     String labName,
                                     String batchName,
                                     String subjectName,
                                     Long experimentId,
                                     LocalDate sessionDate,
                                     LocalTime startTime,
                                     LocalTime endTime,
                                     Long excludeSessionId) {
        validateTimeRange(startTime, endTime);

        ProfessorSubject professorSubject = resolveProfessorSubject(facultyId, subjectName);
        Lab lab = resolveLab(labId, labName);
        Batch batch = resolveBatch(batchName);
        Experiment experiment = resolveOptionalExperiment(experimentId, professorSubject.getSubject());

        checkNoOverlaps(lab, professorSubject.getProfessor(), batch, sessionDate, startTime, endTime, excludeSessionId);

        target.setProfessorSubject(professorSubject);
        target.setLab(lab);
        target.setBatch(batch);
        target.setExperiment(experiment);
        target.setSessionDate(sessionDate);
        target.setStartTime(startTime);
        target.setEndTime(endTime);
    }

    private Experiment resolveOptionalExperiment(Long experimentId, subject sessionSubject) {
        if (experimentId == null) {
            return null;
        }
        Experiment experiment = experimentRepository.findByIdWithDetails(experimentId)
                .orElseThrow(() -> new ResourceNotFoundException("Experiment not found with id: " + experimentId));
        if (!experiment.getSubject().getId().equals(sessionSubject.getId())) {
            throw new InvalidRequestException(
                    "Experiment " + experimentId + " belongs to subject "
                            + experiment.getSubject().getCode()
                            + ", not " + sessionSubject.getCode()
            );
        }
        return experiment;
    }

    private void validateTimeRange(LocalTime startTime, LocalTime endTime) {
        if (!endTime.isAfter(startTime)) {
            throw new InvalidRequestException("End time must be after start time");
        }
    }

    private void ensureAttendanceNotMarked(Long sessionId, String action) {
        if (attendanceRepository.existsByLabSessionId(sessionId)) {
            throw new SessionModificationNotAllowedException(
                    "Cannot " + action + " lab session " + sessionId + " because attendance has already been marked"
            );
        }
    }

    private ProfessorSubject resolveProfessorSubject(String facultyId, String subjectInput) {
        String normalizedFacultyId = facultyId.trim();
        Professor professor = professorRepository.findByFacultyId(normalizedFacultyId);
        if (professor == null) {
            throw new ResourceNotFoundException("Professor not found with faculty_id: " + normalizedFacultyId);
        }

        subject subj = resolveSubject(subjectInput);
        return professorSubjectRepository.findByProfessorIdAndSubjectIdWithDetails(professor.getId(), subj.getId())
                .orElseThrow(() -> new InvalidRequestException(
                        "Professor " + normalizedFacultyId + " is not assigned to subject " + subj.getCode()
                ));
    }

    private Lab resolveLab(Long labId, String labName) {
        if (labId != null) {
            return labRespository.findById(labId)
                    .orElseThrow(() -> new ResourceNotFoundException("Lab not found with id: " + labId));
        }
        if (labName != null && !labName.isBlank()) {
            String normalizedLabName = labName.trim();
            return labRespository.findByName(normalizedLabName)
                    .orElseThrow(() -> new ResourceNotFoundException("Lab not found with name: " + normalizedLabName));
        }
        throw new InvalidRequestException("lab_name or labId is required");
    }

    private Batch resolveBatch(String batchName) {
        String normalizedBatchName = batchName.trim();
        return batchRepository.findByName(normalizedBatchName)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found: " + normalizedBatchName));
    }

    private subject resolveSubject(String subjectInput) {
        String normalizedSubject = subjectInput.trim();
        return subjectRepository.findByCodeIgnoreCase(normalizedSubject)
                .orElseGet(() -> {
                    List<subject> matches = subjectRepository.findAllByNameIgnoreCase(normalizedSubject);
                    if (matches.isEmpty()) {
                        throw new ResourceNotFoundException("Subject not found: " + normalizedSubject);
                    }
                    if (matches.size() > 1) {
                        throw new InvalidRequestException(
                                "Multiple subjects match name '" + normalizedSubject + "'; please specify subject code"
                        );
                    }
                    return matches.get(0);
                });
    }

    private void checkNoOverlaps(Lab lab,
                                 Professor professor,
                                 Batch batch,
                                 LocalDate sessionDate,
                                 LocalTime startTime,
                                 LocalTime endTime,
                                 Long excludeSessionId) {
        List<LabSession> labOverlaps = (excludeSessionId == null)
                ? labSessionRepository.findOverlappingLabSessions(lab.getId(), sessionDate, startTime, endTime)
                : labSessionRepository.findOverlappingLabSessionsExcludingId(lab.getId(), sessionDate, startTime, endTime, excludeSessionId);
        if (!labOverlaps.isEmpty()) {
            LabSession conflict = labOverlaps.get(0);
            throw new DuplicateResourceException(
                    "Lab '" + lab.getName() + "' already has an overlapping session on " + sessionDate
                            + " (" + conflict.getStartTime() + " - " + conflict.getEndTime() + ")"
            );
        }

        List<LabSession> batchOverlaps = (excludeSessionId == null)
                ? labSessionRepository.findOverlappingBatchSessions(batch.getId(), sessionDate, startTime, endTime)
                : labSessionRepository.findOverlappingBatchSessionsExcludingId(batch.getId(), sessionDate, startTime, endTime, excludeSessionId);
        if (!batchOverlaps.isEmpty()) {
            LabSession conflict = batchOverlaps.get(0);
            throw new DuplicateResourceException(
                    "Batch '" + batch.getName() + "' already has an overlapping session on " + sessionDate
                            + " (" + conflict.getStartTime() + " - " + conflict.getEndTime() + ")"
            );
        }

        List<LabSession> professorOverlaps = (excludeSessionId == null)
                ? labSessionRepository.findOverlappingProfessorSessions(professor.getId(), sessionDate, startTime, endTime)
                : labSessionRepository.findOverlappingProfessorSessionsExcludingId(professor.getId(), sessionDate, startTime, endTime, excludeSessionId);
        if (!professorOverlaps.isEmpty()) {
            LabSession conflict = professorOverlaps.get(0);
            throw new DuplicateResourceException(
                    "Professor '" + professor.getFacultyId() + "' already has an overlapping session on " + sessionDate
                            + " (" + conflict.getStartTime() + " - " + conflict.getEndTime() + ")"
            );
        }
    }

    private CreateLabSessionResponseDto entityToResponse(LabSession session, String message) {
        ProfessorSubject professorSubject = session.getProfessorSubject();
        Professor professor = professorSubject.getProfessor();
        subject subj = professorSubject.getSubject();
        Lab lab = session.getLab();
        Batch batch = session.getBatch();
        Experiment experiment = session.getExperiment();

        return CreateLabSessionResponseDto.builder()
                .id(session.getId())
                .professorSubjectId(professorSubject.getId())
                .labId(lab.getId())
                .labName(lab.getName())
                .facultyId(professor.getFacultyId())
                .professorName(professor.getName())
                .batchId(batch.getId())
                .batchName(batch.getName())
                .subjectId(subj.getId())
                .subjectCode(subj.getCode())
                .subjectName(subj.getName())
                .experimentId(experiment != null ? experiment.getId() : null)
                .experimentNo(experiment != null ? experiment.getExpNo() : null)
                .experimentTitle(experiment != null ? experiment.getTitle() : null)
                .sessionDate(session.getSessionDate())
                .startTime(session.getStartTime())
                .endTime(session.getEndTime())
                .version(session.getVersion())
                .message(message)
                .build();
    }
}
