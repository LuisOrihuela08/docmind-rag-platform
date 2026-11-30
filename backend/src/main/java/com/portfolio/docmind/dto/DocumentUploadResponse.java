package com.portfolio.docmind.dto;

public record DocumentUploadResponse(
        String documentId,
        String filename,
        String tenantId,
        String s3Key,
        String status
) {
}
