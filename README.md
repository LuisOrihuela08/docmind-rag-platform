# DocMind — Enterprise RAG Platform

**DocMind** es una plataforma empresarial *Full-Stack* basada en **Retrieval-Augmented Generation (RAG)** que permite consultar documentación técnica, manuales, políticas y comprobantes privados (PDF, DOCX, Markdown, TXT) en lenguaje natural, obteniendo respuestas precisas en **streaming en tiempo real (Server-Sent Events)** con **citas textuales verificables** y **aislamiento Multi-Tenant**.

---

## Arquitectura del Sistema

```mermaid
flowchart LR
    subgraph Client ["Frontend (Angular 19 + Tailwind CSS)"]
        UI["Chat SSE + Upload Drag & Drop + Panel de Citas"]
    end

    subgraph Backend ["Backend (Java 17 · Spring Boot · Spring AI)"]
        DOC_API["POST /api/v1/documents/upload"]
        CHAT_API["POST /api/v1/chat/stream (SSE)\nPOST /api/v1/chat/citations"]
        WORKER["DocumentIngestionWorker\n(PDFBox/Tika + TokenTextSplitter 800/150)"]
    end

    subgraph AWS ["AWS Native Services (LocalStack en local)"]
        S3[("Amazon S3\ndocmind-raw-docs")]
        SQS[["Amazon SQS\ndocmind-ingestion-queue"]]
    end

    subgraph Data ["Vector Store & LLM"]
        PG[("PostgreSQL 16 + pgvector\nHNSW · Cosine · Multi-Tenant")]
        LLM["Ollama (local: llama3.2:3b + nomic-embed-text)\nGroq API (prod: llama-3.3-70b-versatile)"]
    end

    UI -->|"Multipart Upload"| DOC_API
    DOC_API -->|"1. Store Raw File"| S3
    DOC_API -->|"2. Publish Event (Claim-Check)"| SQS
    SQS -->|"3. Consume Async"| WORKER
    S3 -->|"4. Download Bytes"| WORKER
    WORKER -->|"5. Embeddings & Vectors"| PG

    UI -->|"SSE Streaming & Citations"| CHAT_API
    CHAT_API -->|"Cosine Similarity + tenant_id Filter"| PG
    CHAT_API -->|"QuestionAnswerAdvisor + Flux<String>"| LLM
```

---

## Stack Tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Backend** | Java 17 LTS, Spring Boot, Spring AI (`spring-ai-openai`, `spring-ai-pgvector-store`, `QuestionAnswerAdvisor`), Apache Tika, PDFBox |
| **Modelos de IA** | **Local (`local`):** Ollama (`llama3.2:3b` + `nomic-embed-text`, 768 dims) · **Cloud (`prod`):** Groq API (`llama-3.3-70b-versatile`) |
| **Frontend** | Angular 19 (Standalone Components + Signals), Tailwind CSS v4, Fetch `ReadableStream` SSE, AWS Amplify Hosting (`amplify.yml`) |
| **Base de Datos Vectorial** | PostgreSQL 16 + `pgvector` (índice `HNSW`, distancia de coseno) / Amazon Aurora PostgreSQL Serverless v2 |
| **Eventos & Storage** | Amazon S3 (`docmind-raw-docs`) + Amazon SQS (`docmind-ingestion-queue` + DLQ) · LocalStack en desarrollo |
| **IaC & CI/CD** | Terraform modular (`vpc`, `s3_sqs`, `rds`, `iam`, `ecs`), Docker multi-stage, GitHub Actions (`ci.yml`, `deploy.yml`, `destroy.yml`) |

---

## Estructura del Monorepo

```text
docmind-rag-platform/
├── backend/                  # API Spring Boot + Spring AI + Ingestion Worker + Dockerfile
├── frontend/                 # SPA Angular 19 + Tailwind CSS + SSE + amplify.yml
├── docker/                   # Scripts de inicialización de Postgres (pgvector) y LocalStack
├── infra/terraform/          # Módulos Terraform (vpc, s3_sqs, rds, iam, ecs)
├── .github/workflows/        # Pipelines CI, Deploy y Teardown efímero
├── docker-compose.yml        # Postgres + pgvector + Ollama + LocalStack
└── .env.example              # Plantilla de variables de entorno
```

---

## Inicio Rápido en Local

### 1. Configurar variables de entorno
```bash
cp .env.example .env
# Agrega tu LOCALSTACK_AUTH_TOKEN en .env
```

### 2. Levantar infraestructura local (Postgres + pgvector + Ollama + LocalStack)
```bash
docker compose up -d

# Descargar modelos de Ollama (solo la primera vez)
docker exec -it docmind-ollama ollama pull llama3.2:3b
docker exec -it docmind-ollama ollama pull nomic-embed-text
```

### 3. Ejecutar el Backend (Spring Boot)
```bash
cd backend
./mvnw spring-boot:run
```

### 4. Ejecutar el Frontend (Angular 19)
```bash
cd frontend
npm install
ng serve
```
Abre `http://localhost:4200` en tu navegador.

---

## Despliegue Cloud y Control de Costos (Terraform + GitHub Actions)

* **`ci.yml`:** Ejecuta pruebas unitarias del backend, build de producción de Angular y `terraform validate` en cada push/PR.
* **`deploy.yml` (`AWS Infra — Deploy / Destroy`):** Workflow manual (`workflow_dispatch`) donde eliges la rama, el entorno (`prod` / `dev`) y la acción:
  * **`deploy`:** Construye y publica la imagen Docker multi-stage en **Amazon ECR** y aprovisiona **VPC, Aurora Serverless v2, S3, SQS, IAM (Least Privilege) y ECS Fargate + ALB**.
  * **`destroy`:** Ejecuta `terraform destroy` para eliminar toda la infraestructura efímera tras una demo y mantener los costos de AWS en \$0.
