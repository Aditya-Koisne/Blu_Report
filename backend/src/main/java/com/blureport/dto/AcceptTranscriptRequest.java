package com.blureport.dto;

import lombok.Data;

@Data
public class AcceptTranscriptRequest {
    private String transcriptClean; // User can edit before accepting
}