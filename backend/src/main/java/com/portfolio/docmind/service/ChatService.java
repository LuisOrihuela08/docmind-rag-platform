package com.portfolio.docmind.service;

import com.portfolio.docmind.dto.ChatRequest;
import com.portfolio.docmind.dto.CitationDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.vectorstore.QuestionAnswerAdvisor;
import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

import java.util.Collections;
import java.util.List;

@Service
public class ChatService {

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);

    private static final String SYSTEM_PROMPT = """
            Eres DocMind, un asistente empresarial experto en análisis de documentos.
            Responde de forma clara, precisa y directa basándote únicamente en el contexto documental proporcionado.
            Si el contexto incluye tablas, facturas, montos, códigos o listas, extrae y resume los datos concretos solicitados.
            Responde siempre en español (o en el mismo idioma de la pregunta).
            """;

    private static final PromptTemplate RAG_PROMPT_TEMPLATE = new PromptTemplate("""
            A continuación tienes fragmentos reales extraídos de los documentos del usuario:
            ---------------------
            {question_answer_context}
            ---------------------
            Con base únicamente en los fragmentos anteriores, responde de forma clara y directa a la siguiente pregunta del usuario.
            Si hay varios documentos o comprobantes en los fragmentos, menciona los valores de cada uno (por ejemplo, número de documento, importe total, cliente, producto, fecha) según corresponda.
            Si el dato solicitado no aparece en ningún fragmento, indícalo brevemente sin inventar datos.

            Pregunta del usuario: {query}
            Respuesta:
            """);

    private final VectorStore vectorStore;
    private final ChatClient.Builder chatClientBuilder;

    @SuppressWarnings("SpringJavaInjectionPointsAutowiringInspection")
    public ChatService(VectorStore vectorStore, @Autowired(required = false) ChatClient.Builder chatClientBuilder) {
        this.vectorStore = vectorStore;
        this.chatClientBuilder = chatClientBuilder;
    }

    public Flux<String> streamChat(ChatRequest request) {
        log.info("Processing streaming chat request. Tenant: {}", request.tenantId());

        if (chatClientBuilder == null) {
            return Flux.just("Error: ChatClient.Builder no está configurado. Verifica tu perfil activo (local: Ollama / prod: Groq API).");
        }

        SearchRequest searchRequest = buildSearchRequest(request);
        QuestionAnswerAdvisor qaAdvisor = QuestionAnswerAdvisor.builder(vectorStore)
                .searchRequest(searchRequest)
                .promptTemplate(RAG_PROMPT_TEMPLATE)
                .build();

        ChatClient chatClient = chatClientBuilder
                .defaultSystem(SYSTEM_PROMPT)
                .defaultAdvisors(qaAdvisor)
                .build();

        return chatClient.prompt()
                .user(request.message())
                .stream()
                .content();
    }

    public List<CitationDto> getCitations(ChatRequest request) {
        SearchRequest searchRequest = buildSearchRequest(request);
        List<Document> documents = vectorStore.similaritySearch(searchRequest);

        if (documents.isEmpty()) {
            return Collections.emptyList();
        }

        return documents.stream()
                .map(doc -> new CitationDto(
                        (String) doc.getMetadata().getOrDefault("document_id", "unknown"),
                        (String) doc.getMetadata().getOrDefault("filename", "unknown"),
                        doc.getMetadata().get("page_number") instanceof Number num ? num.intValue() : 1,
                        doc.getText() != null && doc.getText().length() > 300
                                ? doc.getText().substring(0, 300) + "..."
                                : doc.getText()
                ))
                .toList();
    }

    private SearchRequest buildSearchRequest(ChatRequest request) {
        SearchRequest.Builder searchRequestBuilder = SearchRequest.builder()
                .query(request.message())
                .similarityThreshold(request.similarityThreshold())
                .topK(request.topK());

        if (request.tenantId() != null && !request.tenantId().isBlank()) {
            FilterExpressionBuilder b = new FilterExpressionBuilder();
            searchRequestBuilder.filterExpression(b.eq("tenant_id", request.tenantId()).build());
        }

        return searchRequestBuilder.build();
    }
}
