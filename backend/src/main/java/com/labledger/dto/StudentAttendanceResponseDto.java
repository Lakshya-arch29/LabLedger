package com.labledger.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentAttendanceResponseDto {

    private String rollNo;
    private String studentName;
    private String batchName;
    private int totalSessions;
    private int presentCount;
    private int absentCount;
    private double overallPercentage;
    private List<SubjectAttendanceSummaryDto> subjects;
}
