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
public class MarkResponseDto {

    private Long id;
    private Long studentId;
    private String rollNo;
    private String studentName;
    private String batchName;
    private Long experimentId;
    private Short expNo;
    private String experimentTitle;
    private String subjectCode;
    private String subjectName;
    private Short maxMarks;
    private Short marksObtained;
    private Boolean entered;
    private String enteredByStaffId;
    private String enteredByName;
    private Instant enteredAt;
    private Long version;
    private String message;
}
