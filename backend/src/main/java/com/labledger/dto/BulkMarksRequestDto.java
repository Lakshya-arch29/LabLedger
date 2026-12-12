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
public class BulkMarksRequestDto {

    @JsonAlias({"staff_id", "enteredByStaffId"})
    @NotBlank(message = "staffId is required")
    private String staffId;

    // Optional: if provided, ensures all entries belong to this batch
    private Long batchId;

    @JsonAlias({"batch_name"})
    private String batchName;

    @NotEmpty(message = "entries must not be empty")
    @Valid
    private List<BulkMarkEntryDto> entries;
}
