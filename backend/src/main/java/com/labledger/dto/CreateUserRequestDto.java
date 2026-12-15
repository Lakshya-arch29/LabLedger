package com.labledger.dto;
import com.labledger.entity.RoleEnum;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter

public class CreateUserRequestDto {


    @NotBlank
    @Size(max = 40)
    private String Username;
    @NotNull
    private RoleEnum role;


}
