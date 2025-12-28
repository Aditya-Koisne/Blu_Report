package com.blureport.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@Document(collection = "reports")
public class Report {
    @Id
    private String id;
    
    private String userId;
    private String orgId;
    private String audioId;
    private List<String> photos;
    
    // Blu-Report: Language used for this report
    private String transcriptLanguage;
    
    // Transcript fields
    private String transcriptRaw;
    private String transcriptClean;
    
    // Blu-Report: User acceptance flag
    private Boolean transcriptAccepted = false;
    
    // Report JSON data
    private Map<String, Object> reportJson;
    
    // Metadata
    private Map<String, Double> gpsCoords;
    private String timestamp;
    private String status; // "draft", "transcript_ready", "accepted", "processing", "complete", "failed"
    
    @CreatedDate
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    private LocalDateTime updatedAt;
}