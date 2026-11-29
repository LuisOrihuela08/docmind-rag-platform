package com.portfolio.docmind.dto;

import java.util.List;

public record ChatResponse(
        String answer,
        List<CitationDto> citations
) {
}
