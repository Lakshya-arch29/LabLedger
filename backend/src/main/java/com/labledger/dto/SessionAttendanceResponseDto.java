package com.labledger.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SessionAttendanceResponseDto {

    private Long sessionId;
    private String batchName;
    private String subjectCode;
    private LocalDate sessionDate;
    private int totalStudents;
    private int presentCount;
    private int absentCount;
    private List<AttendanceRecordDto> records;
}
