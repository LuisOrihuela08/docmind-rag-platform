# PROJECT_CONTEXT.md: DocMind - Enterprise RAG Platform

## 1. Visión General del Proyecto
DocMind es una plataforma backend y web empresarial basada en Retrieval-Augmented Generation (RAG). Permite a los usuarios realizar preguntas en lenguaje natural sobre documentación técnica, manuales y políticas empresariales privadas en formatos PDF/DOCX/Markdown, obteniendo respuestas precisas con citas textuales de origen y streaming en tiempo real (Server-Sent Events).

## 2. Objetivo Principal
Construir una solución desacoplada, resiliente y de nivel productivo que demuestre dominio en:
- Integración de Spring AI con Groq API (Cloud) y Ollama (Local), sin depender de AWS Bedrock.
- Búsqueda semántica usando PostgreSQL con extensión pgvector.
- Arquitectura asíncrona orientada a eventos (S3 -> SQS) para ingesta de documentos.
- Frontend reactivo con streaming (SSE) alojado en AWS Amplify Hosting.
- Despliegue en contenedores (ECS Fargate) gestionado 100% mediante IaC (Terraform) y CI/CD con flujo de destrucción (teardown).

## 3. Stack Tecnológico Estricto
- **Lenguaje & Backend:** Java 17 LTS, Spring Boot 3.3.x+, Spring AI (`spring-ai-openai` para Groq/Ollama, `spring-ai-pgvector-store`).
- **Modelos de IA:**
  - Local: Ollama (`llama3.2:3b` para chat + `nomic-embed-text` para vectores).
  - Producción Cloud: Groq API (`llama-3.3-70b-versatile` / `llama-3.1-8b-instant`).
- **Frontend / Cliente:** React (Vite + Tailwind CSS + Lucide Icons) o Angular. Interfaz con Server-Sent Events (SSE) y visualizador de citas.
- **Alojamiento Frontend:** AWS Amplify Hosting con despliegue continuo desde GitHub.
- **Base de Datos:**
  - Local: Docker Postgres 16 con `pgvector/pgvector:pg16`.
  - Producción: Amazon Aurora PostgreSQL Serverless v2 con extensión `pgvector`.
- **Servicios AWS Nativos:**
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
   - Genera embeddings y almacena vectores en pgvector junto con metadatos (document_id, filename, tenant_id, page_number).
3. **Chat Service (RAG & Streaming):**
   - Recibe la consulta del usuario.
   - Ejecuta `QuestionAnswerAdvisor` con búsqueda por similitud de coseno y filtro de tenant/usuario.
   - Invoca a Groq API (o Ollama en local) vía Spring AI.
   - Retorna la respuesta como `Flux<String>` mediante `text/event-stream`.

## 5. Fases de Implementación para el Agente
- **Fase 1 (Local):** Configurar `docker-compose.yml` (Postgres + pgvector + Ollama). Crear entidades, configuración de `VectorStore` y tests de integración con Testcontainers. Endpoint de chat con streaming funcionando.
- **Fase 2 (Ingesta Asíncrona):** Configurar SQS Listener, parsers de PDF y flujo de chunking a pgvector.
- **Fase 3 (Frontend & Groq):** Desarrollar la SPA en React/Angular y conectar Spring AI con la API de Groq para producción.
- **Fase 4 (IaC & Workflows):** Crear módulos Terraform (`vpc`, `rds`, `ecs`, `s3`, `iam`) y los workflows de GitHub Actions para despliegue y destrucción efímera.

## 6. Reglas de Desarrollo para la IA
- Utilizar siempre Java Records para DTOs inmutables.
- Inyección de dependencias por constructor vía Lombok `@RequiredArgsConstructor` o constructores explícitos.
- Mantener los módulos de Terraform desacoplados y parametrizados con variables.
- Manejar configuración agnóstica de LLM usando perfiles de Spring (`local` -> Ollama, `prod` -> Groq API).