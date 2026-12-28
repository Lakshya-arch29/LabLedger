# Stage 1: Build Spring Boot fat JAR with Java 21 & Maven
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app

# Use Google's CDN mirror of Maven Central to avoid HTTP 429 rate limits on shared CI IPs
RUN mkdir -p /root/.m2 && cat > /root/.m2/settings.xml <<'EOF'
<settings>
  <mirrors>
    <mirror>
      <id>google-maven-central</id>
      <name>GCS Maven Central Mirror</name>
      <url>https://maven-central.storage-download.googleapis.com/maven2/</url>
      <mirrorOf>central</mirrorOf>
    </mirror>
  </mirrors>
</settings>
EOF

COPY pom.xml .
RUN mvn -B -q -Daether.connector.http.retryHandler.count=3 dependency:go-offline

COPY src ./src
RUN mvn -B -q -Daether.connector.http.retryHandler.count=3 package -DskipTests

# Stage 2: Minimal Java 21 runtime image
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S app && adduser -S app -G app
USER app

COPY --from=build /app/target/*.jar app.jar

ENV SPRING_PROFILES_ACTIVE=prod
ENV SERVER_PORT=8080
EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT:-${SERVER_PORT}} -jar app.jar"]
