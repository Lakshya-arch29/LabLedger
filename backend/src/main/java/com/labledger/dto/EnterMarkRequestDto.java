package com.labledger.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.Min;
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
public class EnterMarkRequestDto {

    @JsonAlias({"marks_obtained"})
    @NotNull(message = "marksObtained is required")
    @Min(value = 0, message = "marksObtained cannot be negative")
    private Short marksObtained;

    @JsonAlias({"staff_id", "enteredByStaffId"})
    @NotBlank(message = "staffId is required")
    private String staffId;

    // Required when updating an existing mark; ignored when creating a new mark
    private Long version;

    public EnterMarkRequestDto(Short marksObtained, String staffId) {
        this.marksObtained = marksObtained;
        this.staffId = staffId;
    }
}
