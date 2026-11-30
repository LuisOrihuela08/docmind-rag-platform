package com.portfolio.docmind.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class DocumentProcessingServiceTest {

    @Mock
    private VectorStore vectorStore;

    private DocumentProcessingService processingService;

    @BeforeEach
    void setUp() {
        processingService = new DocumentProcessingService(vectorStore);
    }

    @Test
    @DisplayName("Should extract markdown text, enrich metadata, and store chunks in VectorStore")
    @SuppressWarnings("unchecked")
    void shouldExtractMarkdownAndStoreChunks() {
        String markdown = "# Política de Vacaciones\n\nTodos los empleados tienen derecho a 30 días de vacaciones anuales remuneradas.";
        byte[] bytes = markdown.getBytes(StandardCharsets.UTF_8);

        int chunksStored = processingService.processAndStore(bytes, "doc-99", "politicas.md", "empresa-1");

        assertTrue(chunksStored >= 1);

        ArgumentCaptor<List<Document>> captor = ArgumentCaptor.forClass(List.class);
        verify(vectorStore).add(captor.capture());

        List<Document> savedChunks = captor.getValue();
        assertEquals(chunksStored, savedChunks.size());
        Document firstChunk = savedChunks.get(0);
        assertEquals("doc-99", firstChunk.getMetadata().get("document_id"));
        assertEquals("politicas.md", firstChunk.getMetadata().get("filename"));
        assertEquals("empresa-1", firstChunk.getMetadata().get("tenant_id"));
        assertEquals(1, firstChunk.getMetadata().get("page_number"));
    }
}
