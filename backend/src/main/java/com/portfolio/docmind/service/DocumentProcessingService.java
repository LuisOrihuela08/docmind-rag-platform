package com.portfolio.docmind.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.ai.reader.pdf.PagePdfDocumentReader;
import org.springframework.ai.reader.tika.TikaDocumentReader;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DocumentProcessingService {

    private static final Logger log = LoggerFactory.getLogger(DocumentProcessingService.class);

    private static final int CHUNK_SIZE_TOKENS = 800;
    private static final int CHUNK_OVERLAP_TOKENS = 150;

    private final VectorStore vectorStore;
    private final TokenTextSplitter textSplitter;

    public DocumentProcessingService(VectorStore vectorStore) {
        this.vectorStore = vectorStore;
        this.textSplitter = TokenTextSplitter.builder()
                .withChunkSize(CHUNK_SIZE_TOKENS)
                .withChunkOverlap(CHUNK_OVERLAP_TOKENS)
                .withKeepSeparator(true)
                .build();
    }

    public int processAndStore(byte[] fileBytes, String documentId, String filename, String tenantId) {
        log.info("Starting extraction and chunking for documentId={}, filename={}, tenantId={}",
                documentId, filename, tenantId);

        ByteArrayResource resource = new ByteArrayResource(fileBytes) {
            @Override
            public String getFilename() {
                return filename;
            }
        };

        List<Document> rawDocuments = extractDocuments(resource, filename);
        if (rawDocuments.isEmpty()) {
            log.warn("No text content extracted from documentId={} ({})", documentId, filename);
            return 0;
        }

        List<Document> cleanedDocuments = rawDocuments.stream()
                .map(this::normalizeWhitespace)
                .filter(doc -> doc.getText() != null && !doc.getText().isBlank())
                .toList();

        List<Document> chunks = textSplitter.apply(cleanedDocuments);
        for (Document chunk : chunks) {
            chunk.getMetadata().put("document_id", documentId);
            chunk.getMetadata().put("filename", filename);
            chunk.getMetadata().put("tenant_id", tenantId);
            chunk.getMetadata().putIfAbsent("page_number", 1);
        }

        vectorStore.add(chunks);
        log.info("Stored {} vector chunks in pgvector for documentId={} (filename={})",
                chunks.size(), documentId, filename);
        return chunks.size();
    }

    private Document normalizeWhitespace(Document doc) {
        String text = doc.getText();
        if (text == null) {
            return doc;
        }
        String normalized = text
                .replaceAll("[ \\t]{2,}", " ")
                .replaceAll(" *\\r?\\n *", "\n")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
        return new Document(doc.getId(), normalized, doc.getMetadata());
    }

    private List<Document> extractDocuments(ByteArrayResource resource, String filename) {
        String lowerName = filename != null ? filename.toLowerCase() : "";
        if (lowerName.endsWith(".pdf")) {
            log.debug("Using PagePdfDocumentReader (PDFBox) for {}", filename);
            PagePdfDocumentReader pdfReader = new PagePdfDocumentReader(resource);
            return pdfReader.get();
        }
        log.debug("Using TikaDocumentReader (Apache Tika) for {}", filename);
        TikaDocumentReader tikaReader = new TikaDocumentReader(resource);
        return tikaReader.get();
    }
}
