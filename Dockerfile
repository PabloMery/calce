FROM maven:3.10.0-eclipse-temurin-25 AS compilacion
WORKDIR /app
COPY pom.xml .
COPY src/main src/main
RUN mvn -B -q package

FROM eclipse-temurin:25-jre
COPY --from=compilacion /app/target/calce-backend-*.jar /app.jar
USER nobody
ENTRYPOINT ["java", "-jar", "/app.jar"]
