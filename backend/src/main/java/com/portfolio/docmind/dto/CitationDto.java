package com.portfolio.docmind.dto;

public record CitationDto(
        String documentId,
        String filename,
        Integer pageNumber,
        String snippet
) {
}
