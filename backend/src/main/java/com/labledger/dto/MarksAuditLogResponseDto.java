package com.labledger.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MarksAuditLogResponseDto {

    private Long id;
    private Long marksId;
    private String rollNo;
    private String studentName;
    private Long experimentId;
    private Short expNo;
    private String experimentTitle;
    private String subjectCode;
    private String subjectName;
    private Short oldValue;
    private Short newValue;
    private String changedByStaffId;
    private String changedByName;
    private Instant changedAt;
}
