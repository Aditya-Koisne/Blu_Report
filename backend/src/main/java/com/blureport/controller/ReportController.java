package com.blureport.controller;

import com.blureport.dto.AcceptTranscriptRequest;
import com.blureport.dto.CreateReportRequest;
import com.blureport.dto.UpdateReportRequest;
import com.blureport.model.Report;
import com.blureport.model.User;
import com.blureport.service.ReportService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Map;

@RestController
@RequestMapping("/reports")
public class ReportController {
    
    @Autowired
    private ReportService reportService;
    
    /**
     * Blu-Report: Step 1 - Create report and get transcript
     * Returns report with status="transcript_ready" for user review
     */
    @PostMapping("/create")
    public ResponseEntity<Map<String, String>> createReport(
            @Valid @RequestBody CreateReportRequest request,
            @AuthenticationPrincipal User user) {
        try {
            Report report = reportService.createReport(request, user);
            return ResponseEntity.ok(Map.of(
                "report_id", report.getId(),
                "status", report.getStatus()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
    
    /**
     * Blu-Report: Step 2 - Accept transcript after review
     * User can edit before accepting. Triggers AI report generation.
     */
    @PostMapping("/{reportId}/accept-transcript")
    public ResponseEntity<Map<String, String>> acceptTranscript(
            @PathVariable String reportId,
            @RequestBody AcceptTranscriptRequest request,
            @AuthenticationPrincipal User user) {
        try {
            Report report = reportService.acceptTranscript(reportId, request, user);
            return ResponseEntity.ok(Map.of(
                "status", report.getStatus(),
                "message", "Transcript accepted. Generating report..."
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
    
    @GetMapping
    public ResponseEntity<Map<String, List<Report>>> getReports(
            @AuthenticationPrincipal User user) {
        List<Report> reports = reportService.getReports(user);
        return ResponseEntity.ok(Map.of("reports", reports));
    }
    
    @GetMapping("/{reportId}")
    public ResponseEntity<Report> getReport(
            @PathVariable String reportId,
            @AuthenticationPrincipal User user) {
        try {
            Report report = reportService.getReport(reportId, user);
            return ResponseEntity.ok(report);
        } catch (Exception e) {
            return ResponseEntity.status(404).body(null);
        }
    }
    
    @PutMapping("/{reportId}")
    public ResponseEntity<Map<String, Object>> updateReport(
            @PathVariable String reportId,
            @RequestBody UpdateReportRequest request,
            @AuthenticationPrincipal User user) {
        try {
            Report report = reportService.updateReport(reportId, request, user);
            return ResponseEntity.ok(Map.of(
                "status", "updated",
                "report", report.getReportJson()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
    
    @GetMapping("/{reportId}/share")
    public ResponseEntity<Map<String, String>> getShareInfo(
            @PathVariable String reportId,
            @AuthenticationPrincipal User user) {
        try {
            Map<String, String> shareInfo = reportService.getShareInfo(reportId, user);
            return ResponseEntity.ok(shareInfo);
        } catch (Exception e) {
            return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
        }
    }
    
    @GetMapping("/{reportId}/pdf")
    public ResponseEntity<byte[]> downloadPdf(
            @PathVariable String reportId,
            @AuthenticationPrincipal User user) {
        try {
            Report report = reportService.getReport(reportId, user);
            byte[] pdfBytes = reportService.generatePdfReport(reportId, user);
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDispositionFormData("attachment", "report_" + reportId + ".pdf");
            headers.setContentLength(pdfBytes.length);
            
            return ResponseEntity.ok()
                    .headers(headers)
                    .body(pdfBytes);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(null);
        }
    }
}