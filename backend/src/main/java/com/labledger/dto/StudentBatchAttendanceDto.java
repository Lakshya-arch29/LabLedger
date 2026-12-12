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
public class StudentBatchAttendanceDto {

    private String rollNo;
    private String studentName;
    private int totalSessions;
    private int presentCount;
    private int absentCount;
    private double percentage;
}
