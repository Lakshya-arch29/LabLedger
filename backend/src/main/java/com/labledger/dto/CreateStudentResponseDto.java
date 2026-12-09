package com.labledger.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.labledger.entity.Batch;
@JsonInclude(JsonInclude.Include.NON_NULL)
public class CreateStudentResponseDto {
    private String LoginId;
    private String rollNo;
private String name;
private String batchName;

    public String getLoginId() {
        return LoginId;
    }

    public void setLoginId(String loginId) {
        LoginId = loginId;
    }

    public String getRollNo() {
        return rollNo;
    }

    public void setRollNo(String rollNo) {
        this.rollNo = rollNo;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getBatchName() {
        return batchName;
    }

    public void setBatchName(String batchName) {
        this.batchName = batchName;
    }
}
