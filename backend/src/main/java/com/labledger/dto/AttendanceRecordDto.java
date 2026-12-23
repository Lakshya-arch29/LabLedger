package com.labledger.dto;

import com.labledger.entity.AttendanceEnum;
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
public class AttendanceRecordDto {

    private String rollNo;
    private String studentName;
    private AttendanceEnum status;
    private String markedByStaffId;
    private Instant markedAt;
    private Long version;
}
