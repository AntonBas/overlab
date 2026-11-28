FROM eclipse-temurin:21-jdk-alpine@sha256:c07bb82e004a166b5d3d63b84ad70e2e822f228505e2e0c0b8dfdc2890d22f13 AS build
WORKDIR /workspace
COPY gradlew settings.gradle build.gradle ./
COPY gradle gradle
RUN chmod +x gradlew && ./gradlew --no-daemon --console=plain dependencies > /dev/null
COPY src src
RUN ./gradlew --no-daemon --console=plain bootJar -x test

FROM eclipse-temurin:21-jre-alpine@sha256:5d7689f47d670aca766b9503a70bccc2d73b4eb9221ae8f714ae958313c4ce70
RUN apk add --no-cache libwebp-tools && addgroup -S overlab && adduser -S overlab -G overlab
WORKDIR /app
RUN mkdir -p /app/media && chown overlab:overlab /app/media
COPY --from=build /workspace/build/libs/app.jar app.jar
USER overlab
ARG APP_VERSION=unknown
ENV APP_VERSION=${APP_VERSION} \
    SPRING_PROFILES_ACTIVE=prod \
    MEDIA_DIRECTORY=/app/media \
    JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"
EXPOSE 8080 9091
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD wget -qO- http://localhost:9091/actuator/health/liveness | grep -q UP || exit 1
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
