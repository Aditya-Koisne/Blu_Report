package com.blureport.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;

import java.time.LocalDateTime;

@Data
@Document(collection = "users")
public class User {
    @Id
    private String id;
    
    @Indexed(unique = true)
    private String email;
    
    private String passwordHash;
    private String name;
    private String role; // "worker" or "contractor"
    private String orgId;
    
    // Blu-Report: Language preference
    private String primaryLanguage = "en"; // Default to English
    
    @CreatedDate
    private LocalDateTime createdAt;
}