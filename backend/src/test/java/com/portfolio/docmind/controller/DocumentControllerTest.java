package com.portfolio.docmind.controller;

import com.portfolio.docmind.dto.DocumentUploadResponse;
import com.portfolio.docmind.service.DocumentStorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class DocumentControllerTest {

    private MockMvc mockMvc;

    @Mock
    private DocumentStorageService documentStorageService;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new DocumentController(documentStorageService)).build();
    }

    @Test
    @DisplayName("Should accept valid PDF upload and return 202 Accepted")
    void shouldAcceptValidPdfUpload() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "manual.pdf",
                "application/pdf",
                "dummy pdf content".getBytes()
        );

        DocumentUploadResponse mockResponse = new DocumentUploadResponse(
                "doc-123",
                "manual.pdf",
                "empresa-1",
                "tenants/empresa-1/doc-123/manual.pdf",
                "QUEUED"
        );

        when(documentStorageService.uploadAndEnqueue(any(), eq("empresa-1"))).thenReturn(mockResponse);

        mockMvc.perform(multipart("/api/v1/documents/upload")
                        .file(file)
                        .param("tenantId", "empresa-1"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.documentId").value("doc-123"))
                .andExpect(jsonPath("$.status").value("QUEUED"))
                .andExpect(jsonPath("$.tenantId").value("empresa-1"));
    }

    @Test
    @DisplayName("Should reject unsupported file extensions with 415 Unsupported Media Type")
    void shouldRejectUnsupportedFileExtension() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "malware.exe",
                "application/octet-stream",
                "binary".getBytes()
        );

        mockMvc.perform(multipart("/api/v1/documents/upload")
                        .file(file)
                        .param("tenantId", "empresa-1"))
                .andExpect(status().isUnsupportedMediaType());
    }
}
