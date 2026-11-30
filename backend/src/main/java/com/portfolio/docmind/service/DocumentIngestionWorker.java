package com.portfolio.docmind.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.portfolio.docmind.dto.DocumentIngestionEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.DeleteMessageRequest;
import software.amazon.awssdk.services.sqs.model.Message;
import software.amazon.awssdk.services.sqs.model.ReceiveMessageRequest;

import java.util.List;

@Component
public class DocumentIngestionWorker {

    private static final Logger log = LoggerFactory.getLogger(DocumentIngestionWorker.class);

    private final SqsClient sqsClient;
    private final DocumentStorageService documentStorageService;
    private final DocumentProcessingService documentProcessingService;
    private final ObjectMapper objectMapper;

    @Value("${docmind.aws.sqs.enabled:true}")
    private boolean workerEnabled;

    public DocumentIngestionWorker(
            SqsClient sqsClient,
            DocumentStorageService documentStorageService,
            DocumentProcessingService documentProcessingService) {
        this.sqsClient = sqsClient;
        this.documentStorageService = documentStorageService;
        this.documentProcessingService = documentProcessingService;
        this.objectMapper = new ObjectMapper();
    }

    @Scheduled(fixedDelayString = "${docmind.aws.sqs.poll-interval-ms:3000}")
    public void pollIngestionQueue() {
        if (!workerEnabled) {
            return;
        }

        try {
            String queueUrl = documentStorageService.getOrCreateQueueUrl();
            ReceiveMessageRequest receiveRequest = ReceiveMessageRequest.builder()
                    .queueUrl(queueUrl)
                    .maxNumberOfMessages(5)
                    .waitTimeSeconds(5)
                    .build();

            List<Message> messages = sqsClient.receiveMessage(receiveRequest).messages();
            for (Message message : messages) {
                processMessage(queueUrl, message);
            }
        } catch (Exception e) {
            log.warn("Unable to poll SQS ingestion queue (is LocalStack/AWS reachable?): {}", e.getMessage());
        }
    }

    private void processMessage(String queueUrl, Message message) {
        try {
            DocumentIngestionEvent event = objectMapper.readValue(message.body(), DocumentIngestionEvent.class);
            log.info("Consuming SQS ingestion event: documentId={}, filename={}, tenantId={}",
                    event.documentId(), event.filename(), event.tenantId());

            byte[] fileBytes = documentStorageService.downloadDocument(event.bucket(), event.s3Key());
            int chunksStored = documentProcessingService.processAndStore(
                    fileBytes,
                    event.documentId(),
                    event.filename(),
                    event.tenantId()
            );

            sqsClient.deleteMessage(DeleteMessageRequest.builder()
                    .queueUrl(queueUrl)
                    .receiptHandle(message.receiptHandle())
                    .build());

            log.info("Successfully ingested documentId={} ({} chunks stored in pgvector) and deleted SQS message.",
                    event.documentId(), chunksStored);
        } catch (Exception e) {
            log.error("Failed to process SQS messageId={}: {}", message.messageId(), e.getMessage(), e);
        }
    }
}
