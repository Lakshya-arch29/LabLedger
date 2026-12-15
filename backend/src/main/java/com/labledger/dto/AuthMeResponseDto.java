package com.labledger.dto;

import com.labledger.entity.RoleEnum;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthMeResponseDto {

    private Long id;
    private String username;
    private RoleEnum role;
    private boolean active;

    private String name;
    private String rollNo;
    private String batchName;
    private String facultyId;
    private String staffId;
}
