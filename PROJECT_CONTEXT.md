# PROJECT_CONTEXT.md: DocMind - Enterprise RAG Platform

## 1. Visión General del Proyecto
DocMind es una plataforma backend empresarial basada en Retrieval-Augmented Generation (RAG). Permite a los usuarios y sistemas realizar preguntas en lenguaje natural sobre documentación técnica, manuales y políticas empresariales privadas en formatos PDF/DOCX/Markdown, obteniendo respuestas precisas con citas textuales de origen y streaming en tiempo real (Server-Sent Events).

## 2. Objetivo Principal
Construir una solución desacoplada, resiliente y de nivel productivo que demuestre dominio en:
- Integración de Spring AI con Amazon Bedrock.
- Búsqueda semántica usando PostgreSQL con extensión pgvector.
- Arquitectura asíncrona orientada a eventos para ingesta de documentos pesados.
- Despliegue en contenedores (ECS Fargate) gestionado 100% mediante IaC (Terraform) y CI/CD automatizado con flujo de destrucción (teardown).

## 3. Stack Tecnológico Estricto
- **Lenguaje & Backend:** Java 17 LTS, Spring Boot 3.3.x+, Spring AI (`spring-ai-bedrock-ai`, `spring-ai-pgvector-store`).
- **Frontend / Cliente:** React (Vite + Tailwind CSS + Lucide Icons) o Angular. Cliente web para chat interactivo con Server-Sent Events (SSE) y citas.
- **Alojamiento Frontend:** AWS Amplify Hosting con CI/CD automático conectado a GitHub.
- **Base de Datos:**
  - Local: Docker Postgres 16 con `pgvector/pgvector:pg16`.
  - Producción: Amazon Aurora PostgreSQL Serverless v2 con extensión `pgvector`.
- **Servicios AWS:**
  - Amazon Bedrock (`anthropic.claude-3-5-sonnet-20241022-v2:0` y `amazon.titan-embed-text-v2:0`).
  - Amazon S3 (`docmind-raw-docs`).
  - Amazon SQS (Cola de ingesta desacoplada).
  - Amazon ECS Fargate con Application Load Balancer.
  - Amazon Cognito User Pools (Autenticación OAuth2 / JWT).
  - AWS IAM (Roles con Least Privilege).
- **Herramientas de Test:** Testcontainers (`PostgreSQLContainer`, LocalStack para S3/SQS).
- **IaC & Automatización:** Terraform (módulos limpios) y GitHub Actions (`ci.yml`, `deploy.yml`, `destroy.yml`).

## 4. Arquitectura y Componentes Clave
1. **API Gateway / Ingestion Endpoint:** Recibe el documento y lo guarda en S3, publicando un evento S3 -> SQS.
2. **Ingestion Worker (Spring Service / SQS Listener):**
   - Consume mensaje con clave de S3.
   - Extrae texto con Apache Tika / PDFBox.
   - Aplica `TokenTextSplitter` (chunk size: 800 tokens, chunk overlap: 150 tokens).
   - Genera embeddings con Titan Embeddings G2.
   - Almacena vectores en pgvector junto con metadatos (document_id, filename, tenant_id, page_number).
3. **Chat Service (RAG & Streaming):**
   - Recibe la consulta del usuario.
   - Ejecuta `QuestionAnswerAdvisor` con búsqueda por similitud de coseno y filtro de tenant/usuario.
   - Invoca a Claude 3.5 Sonnet a través de Bedrock.
   - Retorna la respuesta como `Flux<String>` mediante `text/event-stream`.

## 5. Fases de Implementación para el Agente
- **Fase 1 (Local):** Configurar `docker-compose.yml` (Postgres + pgvector). Crear entidades, configuración de `VectorStore` y tests de integración con Testcontainers. Endpoint de chat con streaming funcionando.
- **Fase 2 (Ingesta Asíncrona):** Configurar SQS Listener, parsers de PDF y flujo de chunking a pgvector.
- **Fase 3 (Seguridad & Metadata Filter):** Integrar Spring Security con validación JWT y filtros de metadatos en las consultas de vectores.
- **Fase 4 (IaC & Workflows):** Crear módulos Terraform (`vpc`, `rds`, `ecs`, `s3`, `iam`) y los workflows de GitHub Actions para despliegue y destrucción efímera.

## 6. Reglas de Desarrollo para la IA
- Utilizar siempre Java Records para DTOs inmutables.
- Priorizar inyección de dependencias por constructor vía Lombok `@RequiredArgsConstructor` o constructores explícitos.
- Mantener los módulos de Terraform desacoplados y parametrizados con variables (`main.tf`, `variables.tf`, `outputs.tf`).
- Nunca hardcodear credenciales; usar variables de entorno o AWS IAM Roles / Instance Profiles.

## Estructura del repositorio (proyecto)
docmind-rag-platform/ (Monorepo)
├── backend/
│   ├── src/main/java/com/portfolio/docmind/
│   ├── Dockerfile
│   └── pom.xml / build.gradle
├── frontend/
│   ├── src/ (Componentes de Chat, SSE Hook, Citations)
│   ├── package.json
│   └── amplify.yml
├── infra/
│   └── terraform/ (Módulos ECS, Aurora, S3, SQS, IAM)
├── .github/workflows/
│   ├── ci.yml
│   ├── deploy.yml
│   └── destroy.yml
└── docker-compose.yml (Postgres + pgvector local)