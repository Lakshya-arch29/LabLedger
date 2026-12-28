package com.labledger.dto;

import com.labledger.entity.RoleEnum;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDirectoryEntryDto {
    private String username;
    private String email;
    private RoleEnum role;
    private boolean active;
    private Long version;
    private String name;
    private String identifier; // facultyId (Professor), staffId (Lab Assistant), rollNo (Student)
    private List<String> assigned; // subject codes (Professor), lab names (Lab Assistant), [batchName] (Student)
}
