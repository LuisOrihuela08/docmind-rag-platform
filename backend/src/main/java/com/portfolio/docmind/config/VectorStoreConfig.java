package com.portfolio.docmind.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.transformers.TransformersEmbeddingModel;
import org.springframework.ai.vectorstore.pgvector.PgVectorStore;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration
public class VectorStoreConfig {

    private static final Logger log = LoggerFactory.getLogger(VectorStoreConfig.class);

    @Value("${spring.ai.vectorstore.pgvector.dimensions:768}")
    private int dimensions;

    @Bean
    @Profile("!prod")
    public PgVectorStore localPgVectorStore(
            JdbcTemplate jdbcTemplate,
            @Qualifier("openAiEmbeddingModel") EmbeddingModel embeddingModel) {
        ensurePgVectorExtensions(jdbcTemplate);
        return buildVectorStore(jdbcTemplate, embeddingModel);
    }

    @Bean
    @Profile("prod")
    public PgVectorStore prodPgVectorStore(
            JdbcTemplate jdbcTemplate,
            ObjectProvider<EmbeddingModel> embeddingModelProvider) {
        ensurePgVectorExtensions(jdbcTemplate);
        EmbeddingModel model = embeddingModelProvider.getIfUnique();
        if (model == null) {
            log.info("Initializing TransformersEmbeddingModel (ONNX all-MiniLM-L6-v2) directly for prod profile");
            TransformersEmbeddingModel transformers = new TransformersEmbeddingModel();
            try {
                transformers.afterPropertiesSet();
            } catch (Exception e) {
                throw new IllegalStateException("Failed to initialize TransformersEmbeddingModel", e);
            }
            model = transformers;
        }
        return buildVectorStore(jdbcTemplate, model);
    }

    private PgVectorStore buildVectorStore(JdbcTemplate jdbcTemplate, EmbeddingModel embeddingModel) {
        log.info("Initializing PgVectorStore with dimensions={} and model={}",
                dimensions, embeddingModel.getClass().getSimpleName());
        return PgVectorStore.builder(jdbcTemplate, embeddingModel)
                .dimensions(dimensions)
                .distanceType(PgVectorStore.PgDistanceType.COSINE_DISTANCE)
                .indexType(PgVectorStore.PgIndexType.HNSW)
                .initializeSchema(true)
                .schemaName("public")
                .vectorTableName("vector_store")
                .build();
    }

    private void ensurePgVectorExtensions(JdbcTemplate jdbcTemplate) {
        try {
            jdbcTemplate.execute("CREATE EXTENSION IF NOT EXISTS vector");
            jdbcTemplate.execute("CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\"");
        } catch (Exception e) {
            log.warn("Could not auto-create PostgreSQL extensions (may already exist): {}", e.getMessage());
        }
    }
}
