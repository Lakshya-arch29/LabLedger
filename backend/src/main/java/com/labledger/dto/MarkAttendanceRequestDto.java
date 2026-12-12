package com.labledger.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MarkAttendanceRequestDto {

    @JsonAlias({"staff_id", "markedByStaffId"})
    @NotBlank(message = "staffId is required")
    private String staffId;

    @NotEmpty(message = "records must not be empty")
    @Valid
    private List<AttendanceEntryRequestDto> records;
}
