package com.portfolio.docmind.dto;

import jakarta.validation.constraints.NotBlank;

public record ChatRequest(
        @NotBlank(message = "Message is required")
        String message,
        String tenantId,
        Double similarityThreshold,
        Integer topK
) {
    public ChatRequest {
        if (similarityThreshold == null) {
            similarityThreshold = 0.35;
        }
        if (topK == null) {
            topK = 4;
        }
    }
}
