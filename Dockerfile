FROM maven:3.10.0-eclipse-temurin-25 AS compilacion
WORKDIR /app
COPY pom.xml .
COPY src/main src/main
RUN mvn -B -q package

FROM eclipse-temurin:25-jre
COPY --from=compilacion /app/target/calce-backend-*.jar /app.jar
USER nobody
# si se queda sin memoria, se cierra para que la plataforma lo reinicie
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=60", "-XX:+ExitOnOutOfMemoryError", "-jar", "/app.jar"]
