# Calce

Gestor de postulaciones: compara una oferta con tu perfil, reutiliza CV ya creados y lleva el estado de cada postulación.

## Requisitos
JDK 21, Maven 3.9 y Docker.

## Uso
    mvn verify                 # compila y corre las pruebas (Docker encendido)
    docker compose up -d       # base de datos local
    mvn spring-boot:run        # backend en 127.0.0.1:8080

Todavía no hay endpoints: esta fase es el modelo de datos y la lógica de comparación.

## Límites actuales
- El extractor solo reconoce las tecnologías de su catálogo.
- No distingue un requisito obligatorio de uno deseable, ni frases como "no se requiere Java".
