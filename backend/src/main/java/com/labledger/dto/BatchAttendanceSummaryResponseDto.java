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
public class BatchAttendanceSummaryResponseDto {

    private Long batchId;
    private String batchName;
    private String subjectCode;
    private String subjectName;
    private List<StudentBatchAttendanceDto> students;
}
