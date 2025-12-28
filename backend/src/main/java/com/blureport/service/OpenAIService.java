package com.blureport.service;

import okhttp3.*;
import org.json.JSONArray;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.time.Duration;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
public class OpenAIService {
    
    private static final Logger logger = LoggerFactory.getLogger(OpenAIService.class);
    private static final String OPENAI_API_URL = "https://api.openai.com/v1";
    
    @Value("${openai.api-key}")
    private String apiKey;
    
    @Value("${openai.whisper-model}")
    private String whisperModel;
    
    @Value("${openai.gpt-model}")
    private String gptModel;
    
    private OkHttpClient httpClient;
    
    private OkHttpClient getHttpClient() {
        if (httpClient == null) {
            httpClient = new OkHttpClient.Builder()
                    .connectTimeout(60, TimeUnit.SECONDS)
                    .writeTimeout(60, TimeUnit.SECONDS)
                    .readTimeout(60, TimeUnit.SECONDS)
                    .build();
        }
        return httpClient;
    }
    
    public String transcribeAudio(String audioBase64, String language) throws IOException {
        // Decode base64 to file
        byte[] audioBytes = Base64.getDecoder().decode(audioBase64);
        File tempFile = File.createTempFile("audio", ".m4a");
        
        try (FileOutputStream fos = new FileOutputStream(tempFile)) {
            fos.write(audioBytes);
        }
        
        try {
            RequestBody requestBody = new MultipartBody.Builder()
                    .setType(MultipartBody.FORM)
                    .addFormDataPart("file", tempFile.getName(),
                            RequestBody.create(tempFile, MediaType.parse("audio/m4a")))
                    .addFormDataPart("model", whisperModel)
                    .addFormDataPart("language", language)
                    .build();
            
            Request request = new Request.Builder()
                    .url(OPENAI_API_URL + "/audio/transcriptions")
                    .header("Authorization", "Bearer " + apiKey)
                    .post(requestBody)
                    .build();
            
            try (Response response = getHttpClient().newCall(request).execute()) {
                if (!response.isSuccessful()) {
                    throw new IOException("Whisper API call failed: " + response.code() + " - " + response.body().string());
                }
                
                String responseBody = response.body().string();
                JSONObject json = new JSONObject(responseBody);
                String transcript = json.getString("text");
                
                logger.info("Transcription complete: {}", transcript.substring(0, Math.min(100, transcript.length())));
                return transcript;
            }
        } finally {
            tempFile.delete();
        }
    }
    
    public Map<String, Object> generateReport(String transcript) throws IOException {
        String prompt = "Extract structured information from this work report transcript:\n\n" +
            transcript + "\n\n" +
            "Provide the following in JSON format:\n" +
            "{\n" +
            "  \"job_title\": \"Brief title of the work done\",\n" +
            "  \"summary\": \"Detailed summary of work completed\",\n" +
            "  \"materials\": \"List of materials used\",\n" +
            "  \"location\": \"Work location mentioned\",\n" +
            "  \"issues\": \"Any problems or issues reported\",\n" +
            "  \"next_steps\": \"Recommended next actions\"\n" +
            "}\n\n" +
            "Respond ONLY with valid JSON, no other text.";
        
        JSONObject requestJson = new JSONObject();
        requestJson.put("model", gptModel);
        
        JSONArray messages = new JSONArray();
        messages.put(new JSONObject()
                .put("role", "system")
                .put("content", "You are a helpful assistant that structures work reports from voice transcriptions. Extract key information and format it properly."));
        messages.put(new JSONObject()
                .put("role", "user")
                .put("content", prompt));
        
        requestJson.put("messages", messages);
        
        RequestBody requestBody = RequestBody.create(
                requestJson.toString(),
                MediaType.parse("application/json")
        );
        
        Request request = new Request.Builder()
                .url(OPENAI_API_URL + "/chat/completions")
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .post(requestBody)
                .build();
        
        try (Response response = getHttpClient().newCall(request).execute()) {
            if (!response.isSuccessful()) {
                throw new IOException("GPT API call failed: " + response.code() + " - " + response.body().string());
            }
            
            String responseBody = response.body().string();
            JSONObject responseJson = new JSONObject(responseBody);
            String content = responseJson.getJSONArray("choices")
                    .getJSONObject(0)
                    .getJSONObject("message")
                    .getString("content");
            
            // Parse JSON response
            try {
                content = content.trim();
                if (content.contains("```json")) {
                    content = content.split("```json")[1].split("```")[0].trim();
                } else if (content.contains("```")) {
                    content = content.split("```")[1].split("```")[0].trim();
                }
                
                JSONObject reportJson = new JSONObject(content);
                
                // Convert to Map
                Map<String, Object> resultMap = new HashMap<>();
                for (String key : reportJson.keySet()) {
                    resultMap.put(key, reportJson.get(key));
                }
                return resultMap;
                
            } catch (Exception e) {
                logger.error("Error parsing JSON response", e);
                // Return fallback
                Map<String, Object> fallback = new HashMap<>();
                fallback.put("job_title", "Work Report");
                fallback.put("summary", transcript);
                fallback.put("materials", "N/A");
                fallback.put("location", "N/A");
                fallback.put("issues", "N/A");
                fallback.put("next_steps", "N/A");
                return fallback;
            }
        }
    }
}