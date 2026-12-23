package com.labledger.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.labledger.entity.AttendanceEnum;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceEntryRequestDto {

    @JsonAlias({"roll_no"})
    @NotBlank(message = "rollNo is required")
    private String rollNo;

    @NotNull(message = "status is required")
    private AttendanceEnum status;

    // Required on PUT updates; ignored on POST initial submission
    private Long version;

    public AttendanceEntryRequestDto(String rollNo, AttendanceEnum status) {
        this.rollNo = rollNo;
        this.status = status;
    }
}
