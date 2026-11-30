package com.portfolio.docmind.dto;

public record DocumentIngestionEvent(
        String documentId,
        String bucket,
        String s3Key,
        String filename,
        String tenantId,
        String contentType
) {
}
