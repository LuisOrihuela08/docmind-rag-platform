package com.portfolio.docmind.controller;

import com.portfolio.docmind.dto.ChatRequest;
import com.portfolio.docmind.dto.CitationDto;
import com.portfolio.docmind.service.ChatService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.util.List;

@RestController
@RequestMapping("/api/v1/chat")
@CrossOrigin(origins = "*")
public class ChatController {

    private static final Logger log = LoggerFactory.getLogger(ChatController.class);

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<String>> streamChat(@Valid @RequestBody ChatRequest request) {
        log.info("Received chat stream request for tenant: {}", request.tenantId());
        return chatService.streamChat(request)
                .map(chunk -> ServerSentEvent.<String>builder()
                        .event("message")
                        .data(chunk)
                        .build())
                .concatWith(Flux.just(ServerSentEvent.<String>builder()
                        .event("complete")
                        .data("[DONE]")
                        .build()))
                .onErrorResume(ex -> {
                    log.error("Error during chat stream: {}", ex.getMessage(), ex);
                    return Flux.just(ServerSentEvent.<String>builder()
                            .event("error")
                            .data("Error procesando la solicitud: " + ex.getMessage())
                            .build());
                });
    }

    @PostMapping("/citations")
    public ResponseEntity<List<CitationDto>> getCitations(@Valid @RequestBody ChatRequest request) {
        log.info("Received citations request for tenant: {}", request.tenantId());
        List<CitationDto> citations = chatService.getCitations(request);
        return ResponseEntity.ok(citations);
    }
}
