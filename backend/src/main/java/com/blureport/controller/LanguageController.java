package com.blureport.controller;

import com.blureport.model.Language;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/languages")
public class LanguageController {
    
    @Value("${blu-report.supported-languages}")
    private List<Map<String, String>> supportedLanguages;
    
    /**
     * Blu-Report: Get list of supported languages
     * Used for onboarding and per-report selection
     */
    @GetMapping
    public ResponseEntity<Map<String, List<Language>>> getLanguages() {
        List<Language> languages = new ArrayList<>();
        
        // Fallback if config doesn't load
        if (supportedLanguages == null || supportedLanguages.isEmpty()) {
            languages.add(new Language("en", "English"));
            languages.add(new Language("hi", "Hindi"));
            languages.add(new Language("kn", "Kannada"));
            languages.add(new Language("ta", "Tamil"));
            languages.add(new Language("te", "Telugu"));
            languages.add(new Language("mr", "Marathi"));
        } else {
            for (Map<String, String> lang : supportedLanguages) {
                languages.add(new Language(lang.get("code"), lang.get("name")));
            }
        }
        
        return ResponseEntity.ok(Map.of("languages", languages));
    }
}