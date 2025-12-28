package com.blureport.service;

import com.blureport.model.Report;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfWriter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Map;

@Service
public class PdfService {
    
    private static final Logger logger = LoggerFactory.getLogger(PdfService.class);
    
    public byte[] generateReportPdf(Report report, String workerName) {
        try {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            Document document = new Document(PageSize.A4);
            PdfWriter.getInstance(document, baos);
            
            document.open();
            
            // Title
            Font titleFont = new Font(Font.HELVETICA, 20, Font.BOLD);
            Paragraph title = new Paragraph("Work Report", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            title.setSpacingAfter(20);
            document.add(title);
            
            // Report ID and Date
            Font headerFont = new Font(Font.HELVETICA, 10, Font.NORMAL, Color.GRAY);
            Paragraph reportId = new Paragraph("Report ID: " + report.getId(), headerFont);
            document.add(reportId);
            
            SimpleDateFormat sdf = new SimpleDateFormat("dd MMM yyyy, hh:mm a");
            String formattedDate = sdf.format(new Date());
            if (report.getTimestamp() != null) {
                try {
                    formattedDate = report.getTimestamp();
                } catch (Exception e) {
                    // Use current date if parsing fails
                }
            }
            Paragraph dateP = new Paragraph("Generated: " + formattedDate, headerFont);
            dateP.setSpacingAfter(20);
            document.add(dateP);
            
            // Line separator
            document.add(new Paragraph("_________________________________________________________________"));
            document.add(Chunk.NEWLINE);
            
            // Worker Name
            Font labelFont = new Font(Font.HELVETICA, 12, Font.BOLD);
            Font valueFont = new Font(Font.HELVETICA, 11, Font.NORMAL);
            
            if (workerName != null) {
                Paragraph workerP = new Paragraph();
                workerP.add(new Chunk("Worker: ", labelFont));
                workerP.add(new Chunk(workerName, valueFont));
                workerP.setSpacingAfter(10);
                document.add(workerP);
            }
            
            Map<String, Object> reportJson = report.getReportJson();
            if (reportJson != null) {
                // Job Title
                addField(document, "Job Title", reportJson.get("job_title"), labelFont, valueFont);
                
                // Summary
                addField(document, "Summary", reportJson.get("summary"), labelFont, valueFont);
                
                // Materials
                addField(document, "Materials Used", reportJson.get("materials"), labelFont, valueFont);
                
                // Location
                addField(document, "Location", reportJson.get("location"), labelFont, valueFont);
                
                // Issues
                if (reportJson.containsKey("issues") && reportJson.get("issues") != null) {
                    addField(document, "Issues Reported", reportJson.get("issues"), labelFont, valueFont);
                }
                
                // Next Steps
                if (reportJson.containsKey("next_steps") && reportJson.get("next_steps") != null) {
                    addField(document, "Next Steps", reportJson.get("next_steps"), labelFont, valueFont);
                }
            }
            
            // GPS Coordinates
            if (report.getGpsCoords() != null) {
                Map<String, Double> coords = report.getGpsCoords();
                String coordsStr = String.format("%.6f, %.6f", 
                    coords.getOrDefault("latitude", 0.0),
                    coords.getOrDefault("longitude", 0.0));
                addField(document, "GPS Coordinates", coordsStr, labelFont, valueFont);
            }
            
            // Transcript
            if (report.getTranscriptClean() != null && !report.getTranscriptClean().isEmpty()) {
                document.add(Chunk.NEWLINE);
                document.add(new Paragraph("_________________________________________________________________"));
                document.add(Chunk.NEWLINE);
                
                Paragraph transcriptLabel = new Paragraph("Original Transcript:", labelFont);
                transcriptLabel.setSpacingAfter(10);
                document.add(transcriptLabel);
                
                Font transcriptFont = new Font(Font.HELVETICA, 10, Font.ITALIC, Color.DARK_GRAY);
                Paragraph transcript = new Paragraph(report.getTranscriptClean(), transcriptFont);
                transcript.setAlignment(Element.ALIGN_JUSTIFIED);
                document.add(transcript);
            }
            
            // Footer
            document.add(Chunk.NEWLINE);
            document.add(Chunk.NEWLINE);
            Font footerFont = new Font(Font.HELVETICA, 8, Font.NORMAL, Color.LIGHT_GRAY);
            Paragraph footer = new Paragraph("Generated by Blu-Report App", footerFont);
            footer.setAlignment(Element.ALIGN_CENTER);
            document.add(footer);
            
            document.close();
            
            logger.info("PDF generated successfully for report: {}", report.getId());
            return baos.toByteArray();
            
        } catch (Exception e) {
            logger.error("Error generating PDF for report: {}", report.getId(), e);
            throw new RuntimeException("Failed to generate PDF", e);
        }
    }
    
    private void addField(Document document, String label, Object value, Font labelFont, Font valueFont) 
            throws DocumentException {
        if (value != null && !value.toString().isEmpty() && !"N/A".equals(value.toString())) {
            Paragraph p = new Paragraph();
            p.add(new Chunk(label + ": ", labelFont));
            p.add(new Chunk(value.toString(), valueFont));
            p.setSpacingAfter(12);
            document.add(p);
        }
    }
}
