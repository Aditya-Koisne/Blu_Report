package com.blureport.dto;

import lombok.Data;
import java.util.List;
import java.util.Map;

@Data
public class CreateReportRequest {
    private String audioBase64;
    private List<String> photosBase64;
    private Map<String, Double> gpsCoords;
    private String timestamp;
    
    // Blu-Report: Language selected for this specific report
    private String transcriptLanguage;
}