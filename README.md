# DocMind — Enterprise RAG Platform

**DocMind** es una plataforma empresarial *Full-Stack* basada en **Retrieval-Augmented Generation (RAG)** que permite consultar documentación técnica, manuales, políticas y comprobantes privados (PDF, DOCX, Markdown, TXT) en lenguaje natural, obteniendo respuestas precisas en **streaming en tiempo real (Server-Sent Events)** con **citas textuales verificables**, **autenticación OAuth2 / JWT (Amazon Cognito)** y **aislamiento Multi-Tenant**.

---

## Arquitectura del Sistema

DocMind está diseñado con una arquitectura **agnóstica al proveedor de IA** mediante perfiles de Spring (`local` vs `prod`), permitiendo desarrollo 100% gratuito y offline en local y despliegue automatizado en AWS con control de costos efímero (*Zero ClickOps*).

### 1. Entorno Cloud AWS (Producción — perfil `prod`)

```mermaid
flowchart LR
    User(("Usuario")) -->|"HTTPS"| Amplify["AWS Amplify Gen 3\n(Angular 19 + Tailwind CSS v4)"]
    Amplify -->|"OAuth2 / JWT\nSignUp · Login"| Cognito["Amazon Cognito\nUser Pool (custom:tenant_id)"]
    Amplify -->|"HTTPS + Bearer JWT\nSSE / Upload / Citations"| CF["Amazon CloudFront\n(SSL / TLS · No Cache)"]
    CF -->|"HTTP"| ALB["Application Load Balancer\n(Health: /api/v1/health)"]
    ALB --> ECS["Amazon ECS Fargate\n(Java 17 · Spring Boot 4 · Spring AI\nSpring Security JWT · ONNX Embeddings)"]

    ECS -->|"1. Store Raw File"| S3[("Amazon S3\nPrivate · AES256")]
    ECS -->|"2. Claim-Check Event"| SQS[["Amazon SQS\n+ Dead-Letter Queue"]]
    SQS -->|"3. Async Worker\nPDFBox / Tika + Chunking"| ECS
    ECS -->|"4. Cosine Similarity\n+ tenant_id Filter"| Aurora[("Amazon Aurora PostgreSQL\nServerless v2 + pgvector\n(HNSW · 384 dims)")]
    ECS -->|"5. Streaming LLM\n(Flux<String>)"| Groq["Groq Cloud API\n(openai/gpt-oss-120b)"]
```

### 2. Entorno Local (Desarrollo — perfil `local`)

```mermaid
flowchart LR
    Dev(("Desarrollador")) -->|"localhost:4200"| NG["Angular 19\n(ng serve)"]
    NG -->|"HTTP SSE / REST"| API["Spring Boot 4 Backend\n(localhost:8080 · Security OFF)"]

    subgraph Docker ["Docker Compose Local"]
        LS["LocalStack (:4566)\nS3 + SQS Emulados"]
        PG[("PostgreSQL 16 + pgvector\n(HNSW · 768 dims)")]
        Ollama["Ollama (:11434)\nllama3.2:3b + nomic-embed-text"]
    end

    API -->|"Upload & Queue"| LS
    LS -->|"Async Worker"| API
    API -->|"Vectors & Metadata"| PG
    API -->|"Chat & Embeddings"| Ollama
```

---

## Stack Tecnológico

| Capa | Entorno Local (`local`) | Entorno Cloud AWS (`prod`) |
| :--- | :--- | :--- |
| **Backend & RAG** | Java 17 LTS, Spring Boot 4.2, Spring AI 2.1 (`QuestionAnswerAdvisor`, `TokenTextSplitter` 800/150), PDFBox, Apache Tika | Contenedor Docker multi-stage (`eclipse-temurin:17-jre-jammy`) en **Amazon ECS Fargate** |
| **Chat LLM** | **Ollama** (`llama3.2:3b`) | **Groq Cloud API** (`openai/gpt-oss-120b`) |
| **Embeddings** | **Ollama** (`nomic-embed-text`, 768 dims) | **Spring AI Transformers ONNX** (`all-MiniLM-L6-v2`, 384 dims in-process) |
| **Base de Datos Vectorial** | Docker PostgreSQL 16 + `pgvector` (HNSW, coseno) | **Amazon Aurora PostgreSQL Serverless v2** + `pgvector` |
| **Storage & Eventos** | **LocalStack** (S3 + SQS en `:4566`) | **Amazon S3** (cifrado AES256) + **Amazon SQS** + **DLQ** |
| **Red & Seguridad** | Perfil local sin barrera JWT | **Amazon Cognito User Pools** (OAuth2 / JWT) + Spring Security + **Amazon CloudFront (HTTPS)** + **ALB** + **IAM Least Privilege** |
| **Frontend** | Angular 19 (Standalone + Signals + Tailwind CSS v4) | **AWS Amplify Gen 3** con inyección automática de `COGNITO_CLIENT_ID` y `API_BASE_URL` |
| **IaC & CI/CD** | Docker Compose | **Terraform** modular (`vpc`, `s3_sqs`, `rds`, `cognito`, `iam`, `ecs`) + **GitHub Actions** (`ci.yml`, `deploy.yml`) |

---

## Estructura del Monorepo

```text
docmind-rag-platform/
├── backend/                  # API Spring Boot + Spring AI + Security JWT + Ingestion Worker + Dockerfile
├── frontend/                 # SPA Angular 19 + Cognito Login + SSE + Citations + scripts/inject-env.mjs
├── docker/                   # Scripts de inicialización de Postgres (pgvector) y LocalStack
├── infra/terraform/          # Módulos Terraform (vpc, s3_sqs, rds, cognito, iam, ecs + CloudFront)
├── .github/workflows/        # ci.yml (Build/Test/Validate) y deploy.yml (Deploy / Destroy efímero)
├── docker-compose.yml        # Postgres + pgvector + Ollama + LocalStack
└── .env.example              # Plantilla de variables de entorno locales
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

## Despliegue en AWS y Control de Costos (Zero ClickOps)

### 1. Secretos en GitHub Actions (`Settings → Secrets and variables → Actions`)
* `AWS_ACCESS_KEY_ID`
* `AWS_SECRET_ACCESS_KEY`
* `DB_PASSWORD` (mín. 8 caracteres, sin `@`, `/`, `"` ni espacios)
* `GROQ_API_KEY`

### 2. Pipelines Automatizados
* **`ci.yml`:** En cada `push`/`PR` ejecuta tests unitarios del backend (Maven), build de producción de Angular y `terraform validate`.
* **`deploy.yml` (`AWS Infra — Deploy / Destroy`):** Workflow manual (`workflow_dispatch`) con selector de rama, entorno (`prod`/`dev`) y acción:
  * **`deploy`:** Crea automáticamente el bucket S3 de estado remoto (`docmind-project-<account-id>`), compila y sube la imagen Docker a **ECR**, y aprovisiona **VPC, Aurora Serverless v2, Cognito, S3, SQS + DLQ, IAM Least Privilege, ECS Fargate, ALB y CloudFront HTTPS**.
  * **`destroy`:** Ejecuta `terraform destroy` y elimina también el bucket de estado remoto para dejar los costos de AWS en **\$0.00** al terminar una demo.

### 3. Frontend en AWS Amplify Gen 3
Conecta el repositorio en **AWS Amplify** (`Root directory: frontend`, `Output directory: dist/frontend/browser`) y agrega en **Environment variables** los 2 outputs de Terraform:
* `COGNITO_CLIENT_ID` → valor de `cognito_client_id`
* `API_BASE_URL` → valor de `backend_https_url` (`https://xxxx.cloudfront.net`)
