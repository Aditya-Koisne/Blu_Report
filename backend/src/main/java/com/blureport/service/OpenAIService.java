package com.blureport.service;

import com.theokanning.openai.audio.TranscriptionRequest;
import com.theokanning.openai.completion.chat.ChatCompletionRequest;
import com.theokanning.openai.completion.chat.ChatMessage;
import com.theokanning.openai.completion.chat.ChatMessageRole;
import com.theokanning.openai.service.OpenAiService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;

@Service
public class OpenAIService {
    
    private static final Logger logger = LoggerFactory.getLogger(OpenAIService.class);
    
    @Value("${openai.api-key}")
    private String apiKey;
    
    @Value("${openai.whisper-model}")
    private String whisperModel;
    
    @Value("${openai.gpt-model}")
    private String gptModel;
    
    private OpenAiService openAiService;
    
    private OpenAiService getOpenAiService() {
        if (openAiService == null) {
            openAiService = new OpenAiService(apiKey, Duration.ofSeconds(60));
        }
        return openAiService;
    }
    
    public String transcribeAudio(String audioBase64, String language) throws IOException {
        // Decode base64 to file
        byte[] audioBytes = Base64.getDecoder().decode(audioBase64);
        File tempFile = File.createTempFile("audio", ".m4a");
        
        try (FileOutputStream fos = new FileOutputStream(tempFile)) {
            fos.write(audioBytes);
        }
        
        try {
            TranscriptionRequest transcriptionRequest = TranscriptionRequest.builder()
                    .model(whisperModel)
                    .language(language) // Pass the selected language
                    .build();
            
            String transcript = getOpenAiService()
                    .createTranscription(transcriptionRequest, tempFile)
                    .getText();
            
            logger.info("Transcription complete: {}", transcript.substring(0, Math.min(100, transcript.length())));
            return transcript;
        } finally {
            tempFile.delete();
        }
    }
    
    public Map<String, Object> generateReport(String transcript) {
        String prompt = "Extract structured information from this work report transcript:\\n\\n" +
            transcript + "\\n\\n" +
            "Provide the following in JSON format:\\n" +
            "{\\n" +
            "  \\"job_title\\": \\"Brief title of the work done\\",\\n" +
            "  \\"summary\\": \\"Detailed summary of work completed\\",\\n" +
            "  \\"materials\\": \\"List of materials used\\",\\n" +
            "  \\"location\\": \\"Work location mentioned\\",\\n" +
            "  \\"issues\\": \\"Any problems or issues reported\\",\\n" +
            "  \\"next_steps\\": \\"Recommended next actions\\"\\n" +
            "}\\n\\n" +
            "Respond ONLY with valid JSON, no other text.";
        
        List<ChatMessage> messages = new ArrayList<>();
        messages.add(new ChatMessage(ChatMessageRole.SYSTEM.value(), 
            "You are a helpful assistant that structures work reports from voice transcriptions. Extract key information and format it properly."));
        messages.add(new ChatMessage(ChatMessageRole.USER.value(), prompt));
        
        ChatCompletionRequest chatRequest = ChatCompletionRequest.builder()
                .model(gptModel)
                .messages(messages)
                .build();
        
        String response = getOpenAiService()
                .createChatCompletion(chatRequest)
                .getChoices().get(0)
                .getMessage()
                .getContent();
        
        // Parse JSON response
        try {
            response = response.trim();
            if (response.contains("```json")) {
                response = response.split("```json")[1].split("```")[0].trim();
            } else if (response.contains("```")) {
                response = response.split("```")[1].split("```")[0].trim();
            }
            
            return new com.fasterxml.jackson.databind.ObjectMapper().readValue(response, Map.class);
        } catch (Exception e) {
            logger.error("Error parsing JSON response", e);
            // Return fallback
            return Map.of(
                "job_title", "Work Report",
                "summary", transcript,
                "materials", "N/A",
                "location", "N/A",
                "issues", "N/A",
                "next_steps", "N/A"
            );
        }
    }
}