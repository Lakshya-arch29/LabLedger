package com.labledger.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SubjectAttendanceSummaryDto {

    private String subjectCode;
    private String subjectName;
    private int totalSessions;
    private int presentCount;
    private int absentCount;
    private double percentage;
}
