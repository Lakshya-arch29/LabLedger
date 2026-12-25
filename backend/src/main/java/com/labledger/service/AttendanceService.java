package com.labledger.service;

import com.labledger.dto.AttendanceCalendarDayDto;
import com.labledger.dto.AttendanceEntryRequestDto;
import com.labledger.dto.AttendanceRecordDto;
import com.labledger.dto.BatchAttendanceSummaryResponseDto;
import com.labledger.dto.MarkAttendanceRequestDto;
import com.labledger.dto.RosterStudentDto;
import com.labledger.dto.SessionAttendanceResponseDto;
import com.labledger.dto.SessionRosterResponseDto;
import com.labledger.dto.StudentAttendanceResponseDto;
import com.labledger.dto.StudentBatchAttendanceDto;
import com.labledger.dto.SubjectAttendanceSummaryDto;
import com.labledger.entity.Attendance;
import com.labledger.entity.AttendanceEnum;
import com.labledger.entity.Batch;
import com.labledger.entity.Lab;
import com.labledger.entity.LabAssistant;
import com.labledger.entity.LabSession;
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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final LabSessionRepository labSessionRepository;
    private final StudentRepository studentRepository;
    private final LabAssistantRepository labAssistantRepository;
    private final BatchRepository batchRepository;
    private final SubjectRepository subjectRepository;
    private final ExperimentService experimentService;

    public AttendanceService(AttendanceRepository attendanceRepository,
                             LabSessionRepository labSessionRepository,
                             StudentRepository studentRepository,
                             LabAssistantRepository labAssistantRepository,
                             BatchRepository batchRepository,
                             SubjectRepository subjectRepository,
                             ExperimentService experimentService) {
        this.attendanceRepository = attendanceRepository;
        this.labSessionRepository = labSessionRepository;
        this.studentRepository = studentRepository;
        this.labAssistantRepository = labAssistantRepository;
        this.batchRepository = batchRepository;
        this.subjectRepository = subjectRepository;
        this.experimentService = experimentService;
    }

    @Transactional(readOnly = true)
    public SessionRosterResponseDto getSessionRoster(Long sessionId) {
        LabSession session = findSessionOrThrow(sessionId);
        List<RosterStudentDto> students = studentRepository.findByBatchIdWithDetails(session.getBatch().getId())
                .stream()
                .sorted(Comparator.comparing(student::getRollNo))
                .map(s -> new RosterStudentDto(s.getRollNo(), s.getName()))
                .toList();

        subject subj = session.getProfessorSubject().getSubject();
        return SessionRosterResponseDto.builder()
                .sessionId(session.getId())
                .labName(session.getLab().getName())
                .batchName(session.getBatch().getName())
                .subjectCode(subj.getCode())
                .subjectName(subj.getName())
                .sessionDate(session.getSessionDate())
                .startTime(session.getStartTime())
                .endTime(session.getEndTime())
                .attendanceMarked(attendanceRepository.existsByLabSessionId(sessionId))
                .students(students)
                .build();
    }

    @Transactional
    public SessionAttendanceResponseDto submitAttendance(Long sessionId, MarkAttendanceRequestDto dto) {
        LabSession session = findSessionOrThrow(sessionId);
        ensureSessionNotInFuture(session);

        if (attendanceRepository.existsByLabSessionId(sessionId)) {
            throw new DuplicateResourceException(
                    "Attendance has already been marked for session " + sessionId + ". Use PUT to update."
            );
        }

        LabAssistant assistant = resolveAssignedAssistant(session, dto.getStaffId());

        List<student> batchStudents = studentRepository.findByBatchIdWithDetails(session.getBatch().getId());
        if (batchStudents.isEmpty()) {
            throw new InvalidRequestException("No students registered in batch " + session.getBatch().getName());
        }

        Map<String, student> batchStudentByRollNo = new HashMap<>();
        for (student s : batchStudents) {
            batchStudentByRollNo.put(s.getRollNo(), s);
        }

        Set<String> seenRollNos = new LinkedHashSet<>();
        List<Attendance> toSave = new ArrayList<>();
        for (AttendanceEntryRequestDto entry : dto.getRecords()) {
            String rollNo = entry.getRollNo().trim();
            if (!seenRollNos.add(rollNo)) {
                throw new InvalidRequestException("Duplicate rollNo in attendance submission: " + rollNo);
            }
            student s = batchStudentByRollNo.get(rollNo);
            if (s == null) {
                throw new InvalidRequestException(
                        "Student " + rollNo + " does not belong to batch " + session.getBatch().getName()
                );
            }

            Attendance attendance = new Attendance();
            attendance.setLabSession(session);
            attendance.setStudent(s);
            attendance.setStatus(entry.getStatus());
            attendance.setMarkedBy(assistant);
            toSave.add(attendance);
        }

        if (seenRollNos.size() != batchStudentByRollNo.size()) {
            List<String> missingRolls = batchStudents.stream()
                    .map(student::getRollNo)
                    .filter(r -> !seenRollNos.contains(r))
                    .sorted()
                    .toList();
            throw new InvalidRequestException(
                    "All students in the roster must be included. Missing rollNo(s): " + String.join(", ", missingRolls)
            );
        }

        List<Attendance> saved = attendanceRepository.saveAll(toSave);
        saved.sort(Comparator.comparing(a -> a.getStudent().getRollNo()));
        return buildSessionAttendanceResponse(session, saved);
    }

    @Transactional
    public SessionAttendanceResponseDto updateAttendance(Long sessionId, MarkAttendanceRequestDto dto) {
        LabSession session = findSessionOrThrow(sessionId);
        ensureSessionNotInFuture(session);
        List<Attendance> existing = attendanceRepository.findByLabSessionIdWithDetails(sessionId);
        if (existing.isEmpty()) {
            throw new ResourceNotFoundException(
                    "Attendance has not been marked yet for session " + sessionId + ". Use POST to submit first."
            );
        }

        LabAssistant assistant = resolveAssignedAssistant(session, dto.getStaffId());

        Map<String, Attendance> attendanceByRollNo = new HashMap<>();
        for (Attendance a : existing) {
            attendanceByRollNo.put(a.getStudent().getRollNo(), a);
        }

        Set<String> seenRollNos = new LinkedHashSet<>();
        List<Attendance> toUpdate = new ArrayList<>();
        Instant now = Instant.now();

        for (AttendanceEntryRequestDto entry : dto.getRecords()) {
            String rollNo = entry.getRollNo().trim();
            if (!seenRollNos.add(rollNo)) {
                throw new InvalidRequestException("Duplicate rollNo in attendance update: " + rollNo);
            }
            Attendance record = attendanceByRollNo.get(rollNo);
            if (record == null) {
                throw new InvalidRequestException(
                        "No attendance record found in session " + sessionId + " for rollNo: " + rollNo
                );
            }
            OptimisticLockValidator.assertVersionMatches(
                    "Attendance for roll " + rollNo, entry.getVersion(), record.getVersion()
            );
            record.setStatus(entry.getStatus());
            record.setMarkedBy(assistant);
            record.setMarkedAt(now);
            toUpdate.add(record);
        }

        attendanceRepository.saveAll(toUpdate);
        return buildSessionAttendanceResponse(session, existing);
    }

    @Transactional(readOnly = true)
    public SessionAttendanceResponseDto getSessionAttendance(Long sessionId) {
        LabSession session = findSessionOrThrow(sessionId);
        List<Attendance> records = attendanceRepository.findByLabSessionIdWithDetails(sessionId);
        return buildSessionAttendanceResponse(session, records);
    }

    @Transactional(readOnly = true)
    public StudentAttendanceResponseDto getStudentAttendance(String rollNo, String subjectName) {
        String normalizedRollNo = rollNo.trim();
        student foundStudent = studentRepository.findByRollNoWithDetails(normalizedRollNo)
                .orElseThrow(() -> new ResourceNotFoundException("Student with Roll No. " + normalizedRollNo + " does not exist"));

        List<Attendance> records;
        if (subjectName != null && !subjectName.isBlank()) {
            subject subj = experimentService.resolveSubjectByNameWithCodeFallback(subjectName);
            records = attendanceRepository.findByStudentIdAndSubjectIdWithDetails(foundStudent.getId(), subj.getId());
        } else {
            records = attendanceRepository.findByStudentIdWithDetails(foundStudent.getId());
        }

        Map<Long, List<Attendance>> bySubjectId = new LinkedHashMap<>();
        for (Attendance a : records) {
            Long subjId = a.getLabSession().getProfessorSubject().getSubject().getId();
            bySubjectId.computeIfAbsent(subjId, k -> new ArrayList<>()).add(a);
        }

        List<SubjectAttendanceSummaryDto> subjectSummaries = new ArrayList<>();
        int totalAll = 0;
        int presentAll = 0;

        for (List<Attendance> subjectRecords : bySubjectId.values()) {
            subject subj = subjectRecords.get(0).getLabSession().getProfessorSubject().getSubject();
            int total = subjectRecords.size();
            int present = (int) subjectRecords.stream()
                    .filter(a -> a.getStatus() == AttendanceEnum.PRESENT)
                    .count();
            int absent = total - present;

            totalAll += total;
            presentAll += present;

            subjectSummaries.add(SubjectAttendanceSummaryDto.builder()
                    .subjectCode(subj.getCode())
                    .subjectName(subj.getName())
                    .totalSessions(total)
                    .presentCount(present)
                    .absentCount(absent)
                    .percentage(calculatePercentage(present, total))
                    .build());
        }

        return StudentAttendanceResponseDto.builder()
                .rollNo(foundStudent.getRollNo())
                .studentName(foundStudent.getName())
                .batchName(foundStudent.getBatch().getName())
                .totalSessions(totalAll)
                .presentCount(presentAll)
                .absentCount(totalAll - presentAll)
                .overallPercentage(calculatePercentage(presentAll, totalAll))
                .subjects(subjectSummaries)
                .build();
    }

    @Transactional(readOnly = true)
    public BatchAttendanceSummaryResponseDto getBatchAttendanceSummary(Long batchId, Long subjectId, String subjectName) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + batchId));

        subject subj = resolveOptionalSubject(subjectId, subjectName);

        List<student> batchStudents = studentRepository.findByBatchIdWithDetails(batchId);
        List<Attendance> records = (subj != null)
                ? attendanceRepository.findByBatchIdAndSubjectIdWithDetails(batchId, subj.getId())
                : attendanceRepository.findByBatchIdWithDetails(batchId);

        Map<Long, int[]> countsByStudentId = new HashMap<>();
        for (Attendance a : records) {
            int[] counts = countsByStudentId.computeIfAbsent(a.getStudent().getId(), k -> new int[2]);
            counts[0]++; // total
            if (a.getStatus() == AttendanceEnum.PRESENT) {
                counts[1]++; // present
            }
        }

        List<StudentBatchAttendanceDto> studentSummaries = batchStudents.stream()
                .sorted(Comparator.comparing(student::getRollNo))
                .map(s -> {
                    int[] counts = countsByStudentId.getOrDefault(s.getId(), new int[2]);
                    int total = counts[0];
                    int present = counts[1];
                    return StudentBatchAttendanceDto.builder()
                            .rollNo(s.getRollNo())
                            .studentName(s.getName())
                            .totalSessions(total)
                            .presentCount(present)
                            .absentCount(total - present)
                            .percentage(calculatePercentage(present, total))
                            .build();
                })
                .toList();

        return BatchAttendanceSummaryResponseDto.builder()
                .batchId(batch.getId())
                .batchName(batch.getName())
                .subjectCode(subj != null ? subj.getCode() : null)
                .subjectName(subj != null ? subj.getName() : null)
                .students(studentSummaries)
                .build();
    }

    private LabSession findSessionOrThrow(Long sessionId) {
        return labSessionRepository.findByIdWithDetails(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Lab session not found with id: " + sessionId));
    }

    private LabAssistant resolveAssignedAssistant(LabSession session, String staffId) {
        String normalizedStaffId = staffId.trim();
        LabAssistant assistant = labAssistantRepository.findBystaffId(normalizedStaffId);
        if (assistant == null) {
            throw new ResourceNotFoundException("Lab assistant not found with staffId: " + normalizedStaffId);
        }

        Lab lab = session.getLab();
        if (!lab.getAssistant().getId().equals(assistant.getId())) {
            throw new InvalidRequestException(
                    "Lab assistant " + normalizedStaffId + " is not assigned to lab " + lab.getName()
            );
        }
        return assistant;
    }

    private subject resolveOptionalSubject(Long subjectId, String subjectName) {
        if (subjectId != null && subjectName != null && !subjectName.isBlank()) {
            subject byId = subjectRepository.findById(subjectId)
                    .orElseThrow(() -> new ResourceNotFoundException("Subject not found with id: " + subjectId));
            subject byName = experimentService.resolveSubjectByNameWithCodeFallback(subjectName);
            if (!byId.getId().equals(byName.getId())) {
                throw new InvalidRequestException("subjectId and subjectName refer to different subjects");
            }
            return byId;
        }
        if (subjectId != null) {
            return subjectRepository.findById(subjectId)
                    .orElseThrow(() -> new ResourceNotFoundException("Subject not found with id: " + subjectId));
        }
        if (subjectName != null && !subjectName.isBlank()) {
            return experimentService.resolveSubjectByNameWithCodeFallback(subjectName);
        }
        return null;
    }

    private SessionAttendanceResponseDto buildSessionAttendanceResponse(LabSession session, List<Attendance> records) {
        int presentCount = (int) records.stream()
                .filter(a -> a.getStatus() == AttendanceEnum.PRESENT)
                .count();

        List<AttendanceRecordDto> recordDtos = records.stream()
                .map(a -> AttendanceRecordDto.builder()
                        .rollNo(a.getStudent().getRollNo())
                        .studentName(a.getStudent().getName())
                        .status(a.getStatus())
                        .markedByStaffId(a.getMarkedBy().getStaffId())
                        .markedAt(a.getMarkedAt())
                        .version(a.getVersion())
                        .build())
                .toList();

        return SessionAttendanceResponseDto.builder()
                .sessionId(session.getId())
                .batchName(session.getBatch().getName())
                .subjectCode(session.getProfessorSubject().getSubject().getCode())
                .sessionDate(session.getSessionDate())
                .totalStudents(recordDtos.size())
                .presentCount(presentCount)
                .absentCount(recordDtos.size() - presentCount)
                .records(recordDtos)
                .build();
    }

    @Transactional(readOnly = true)
    public List<AttendanceCalendarDayDto> getStudentAttendanceCalendar(String rollNo,
                                                                       String subjectName,
                                                                       String month) {
        String normalizedRollNo = rollNo.trim();
        student foundStudent = studentRepository.findByRollNoWithDetails(normalizedRollNo)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Student with Roll No. " + normalizedRollNo + " does not exist"
                ));

        subject subj = experimentService.resolveSubjectByNameWithCodeFallback(subjectName);
        YearMonth ym = parseYearMonth(month);
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();

        return attendanceRepository
                .findByStudentIdAndSubjectIdAndDateRange(foundStudent.getId(), subj.getId(), start, end)
                .stream()
                .map(a -> AttendanceCalendarDayDto.builder()
                        .sessionId(a.getLabSession().getId())
                        .date(a.getLabSession().getSessionDate())
                        .startTime(a.getLabSession().getStartTime())
                        .endTime(a.getLabSession().getEndTime())
                        .status(a.getStatus())
                        .build())
                .toList();
    }

    private void ensureSessionNotInFuture(LabSession session) {
        if (session.getSessionDate().isAfter(LocalDate.now())) {
            throw new SessionModificationNotAllowedException(
                    "Cannot mark or update attendance for future session scheduled on " + session.getSessionDate()
            );
        }
    }

    private YearMonth parseYearMonth(String month) {
        if (month == null || month.isBlank()) {
            throw new InvalidRequestException("month is required in YYYY-MM format");
        }
        try {
            return YearMonth.parse(month.trim());
        } catch (DateTimeParseException ex) {
            throw new InvalidRequestException("Invalid month format '" + month + "'. Use YYYY-MM.");
        }
    }

    private double calculatePercentage(int present, int total) {
        if (total == 0) {
            return 0.0;
        }
        return Math.round((present * 100.0 / total) * 100.0) / 100.0;
    }
}
