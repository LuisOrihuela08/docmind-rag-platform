# ==========================================
# Stage 1: Build with Maven (Java 17)
# ==========================================
FROM maven:3.9.9-eclipse-temurin-17 AS builder
WORKDIR /app

COPY pom.xml .
RUN mvn dependency:go-offline -B

COPY src ./src
RUN mvn clean package -DskipTests -B

# ==========================================
# Stage 2: Minimal Runtime Image (glibc for ONNX Runtime, Non-Root)
# ==========================================
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app

RUN groupadd -r docmind && useradd -r -g docmind -m docmind
USER docmind:docmind

COPY --from=builder /app/target/*.jar app.jar

EXPOSE 8080

ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
