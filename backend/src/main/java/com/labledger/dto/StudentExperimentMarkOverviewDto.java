package com.labledger.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentExperimentMarkOverviewDto {
    private Long experimentId;
    private Short expNo;
    private String title;
    private Short maxMarks;
    private Long marksId;
    private Short marksObtained;
    private Long version;
    private LocalDate scheduledDate;
    private long batchGradedCount;
    private Double batchAverage;
    private String standing;
}
