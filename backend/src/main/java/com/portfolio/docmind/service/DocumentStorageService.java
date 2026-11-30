package com.portfolio.docmind.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.portfolio.docmind.dto.DocumentIngestionEvent;
import com.portfolio.docmind.dto.DocumentUploadResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.CreateBucketRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.HeadBucketRequest;
import software.amazon.awssdk.services.s3.model.NoSuchBucketException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.CreateQueueRequest;
import software.amazon.awssdk.services.sqs.model.GetQueueUrlRequest;
import software.amazon.awssdk.services.sqs.model.QueueDoesNotExistException;
import software.amazon.awssdk.services.sqs.model.SendMessageRequest;

import java.io.IOException;
import java.util.UUID;

@Service
public class DocumentStorageService {

    private static final Logger log = LoggerFactory.getLogger(DocumentStorageService.class);

    private final S3Client s3Client;
    private final SqsClient sqsClient;
    private final ObjectMapper objectMapper;

    @Value("${docmind.aws.s3.bucket:docmind-raw-docs}")
    private String bucketName;

    @Value("${docmind.aws.sqs.queue-name:docmind-ingestion-queue}")
    private String queueName;

    private volatile String cachedQueueUrl;

    public DocumentStorageService(S3Client s3Client, SqsClient sqsClient) {
        this.s3Client = s3Client;
        this.sqsClient = sqsClient;
        this.objectMapper = new ObjectMapper();
    }

    public DocumentUploadResponse uploadAndEnqueue(MultipartFile file, String tenantId) {
        String documentId = UUID.randomUUID().toString();
        String originalFilename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document";
        String sanitizedFilename = originalFilename.replaceAll("[^a-zA-Z0-9._-]", "_");
        String s3Key = String.format("tenants/%s/%s/%s", tenantId, documentId, sanitizedFilename);
        String contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";

        ensureBucketExists();

        try {
            PutObjectRequest putRequest = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(s3Key)
                    .contentType(contentType)
                    .build();

            s3Client.putObject(putRequest, RequestBody.fromBytes(file.getBytes()));
            log.info("Uploaded document {} to s3://{}/{}", documentId, bucketName, s3Key);
        } catch (IOException e) {
            throw new IllegalStateException("Failed to read uploaded file bytes for " + originalFilename, e);
        }

        DocumentIngestionEvent event = new DocumentIngestionEvent(
                documentId,
                bucketName,
                s3Key,
                originalFilename,
                tenantId,
                contentType
        );

        publishIngestionEvent(event);

        return new DocumentUploadResponse(
                documentId,
                originalFilename,
                tenantId,
                s3Key,
                "QUEUED"
        );
    }

    public byte[] downloadDocument(String bucket, String s3Key) {
        GetObjectRequest getRequest = GetObjectRequest.builder()
                .bucket(bucket)
                .key(s3Key)
                .build();
        ResponseBytes<GetObjectResponse> objectBytes = s3Client.getObjectAsBytes(getRequest);
        return objectBytes.asByteArray();
    }

    public String getOrCreateQueueUrl() {
        if (cachedQueueUrl != null) {
            return cachedQueueUrl;
        }
        try {
            cachedQueueUrl = sqsClient.getQueueUrl(GetQueueUrlRequest.builder()
                    .queueName(queueName)
                    .build()).queueUrl();
        } catch (QueueDoesNotExistException e) {
            log.info("SQS queue '{}' does not exist yet. Creating it...", queueName);
            cachedQueueUrl = sqsClient.createQueue(CreateQueueRequest.builder()
                    .queueName(queueName)
                    .build()).queueUrl();
        }
        return cachedQueueUrl;
    }

    private void ensureBucketExists() {
        try {
            s3Client.headBucket(HeadBucketRequest.builder().bucket(bucketName).build());
        } catch (NoSuchBucketException e) {
            log.info("S3 bucket '{}' does not exist yet. Creating it...", bucketName);
            s3Client.createBucket(CreateBucketRequest.builder().bucket(bucketName).build());
        }
    }

    private void publishIngestionEvent(DocumentIngestionEvent event) {
        try {
            String queueUrl = getOrCreateQueueUrl();
            String payload = objectMapper.writeValueAsString(event);

            sqsClient.sendMessage(SendMessageRequest.builder()
                    .queueUrl(queueUrl)
                    .messageBody(payload)
                    .build());

            log.info("Published ingestion event to SQS for documentId={} (tenant={})", event.documentId(), event.tenantId());
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Failed to serialize DocumentIngestionEvent", e);
        }
    }
}
