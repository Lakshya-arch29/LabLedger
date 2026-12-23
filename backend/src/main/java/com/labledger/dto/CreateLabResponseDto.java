package com.labledger.dto;

import com.labledger.entity.LabAssistant;
import lombok.AllArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CreateLabResponseDto {
    private String name;
    private String Assistant_Name;
    private String staff_id;
    private Long version;

    public CreateLabResponseDto(String name, String Assistant_Name, String staff_id) {
        this.name = name;
        this.Assistant_Name = Assistant_Name;
        this.staff_id = staff_id;
    }
}
