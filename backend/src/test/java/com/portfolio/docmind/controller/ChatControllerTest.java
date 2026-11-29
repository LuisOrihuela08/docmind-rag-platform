package com.portfolio.docmind.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.portfolio.docmind.dto.ChatRequest;
import com.portfolio.docmind.dto.CitationDto;
import com.portfolio.docmind.service.ChatService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ChatControllerTest {

    private MockMvc mockMvc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Mock
    private ChatService chatService;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new ChatController(chatService)).build();
    }

    @Test
    @DisplayName("Should return citations successfully")
    void shouldReturnCitations() throws Exception {
        ChatRequest request = new ChatRequest("What is the company policy?", "tenant-1", 0.75, 3);
        CitationDto citation = new CitationDto("doc-1", "policy.pdf", 5, "Sample policy text snippet...");

        when(chatService.getCitations(any(ChatRequest.class))).thenReturn(List.of(citation));

        mockMvc.perform(post("/api/v1/chat/citations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].documentId").value("doc-1"))
                .andExpect(jsonPath("$[0].filename").value("policy.pdf"))
                .andExpect(jsonPath("$[0].pageNumber").value(5));
    }

    @Test
    @DisplayName("Should validate required message field")
    void shouldValidateBlankMessage() throws Exception {
        ChatRequest request = new ChatRequest("", "tenant-1", 0.75, 3);

        mockMvc.perform(post("/api/v1/chat/citations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }
}
