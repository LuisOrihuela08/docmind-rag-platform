package com.portfolio.docmind.controller;

import com.portfolio.docmind.dto.DocumentUploadResponse;
import com.portfolio.docmind.service.DocumentStorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Set;

@RestController
@RequestMapping("/api/v1/documents")
@CrossOrigin(origins = "*")
public class DocumentController {

    private static final Logger log = LoggerFactory.getLogger(DocumentController.class);
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".pdf", ".docx", ".md", ".txt");

    private final DocumentStorageService documentStorageService;

    public DocumentController(DocumentStorageService documentStorageService) {
        this.documentStorageService = documentStorageService;
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DocumentUploadResponse> uploadDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "tenantId", defaultValue = "default") String tenantId) {

        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        boolean supported = ALLOWED_EXTENSIONS.stream().anyMatch(filename::endsWith);
        if (!supported) {
            log.warn("Rejected unsupported file type: {}", filename);
            return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).build();
        }

        log.info("Received document upload '{}' ({} bytes) for tenant: {}", file.getOriginalFilename(), file.getSize(), tenantId);
        DocumentUploadResponse response = documentStorageService.uploadAndEnqueue(file, tenantId);
        return ResponseEntity.accepted().body(response);
    }
}
