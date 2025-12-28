package com.blureport.dto;

import lombok.Data;

@Data
public class UpdateReportRequest {
    private String jobTitle;
    private String summary;
    private String materials;
    private String location;
}