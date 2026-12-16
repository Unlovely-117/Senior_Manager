# syntax=docker/dockerfile:1

FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /workspace

COPY pom.xml ./
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN rm -f src/infrastructure/bootstrap/ResetAdministratorPassword.java src/infrastructure/ArchivoUsuarios.java src/infrastructure/ArchivoProfesionales.java && \
    mvn -B -DskipTests compile dependency:copy-dependencies -DincludeScope=runtime

FROM eclipse-temurin:17-jre-jammy AS runtime
WORKDIR /app

RUN groupadd --system appgroup && useradd --system --gid appgroup --no-create-home appuser

COPY --from=build /workspace/target/classes /app/classes
COPY --from=build /workspace/target/dependency /app/dependency
COPY migrations /app/migrations
COPY config /app/config

RUN chown -R appuser:appgroup /app
USER appuser

ENV SENIOR_MANAGE_BIND_ADDRESS=0.0.0.0 \
    PORT=8080 \
    SENIOR_MANAGE_AUTO_BOOTSTRAP=true \
    SENIOR_MANAGE_PERMISSION_MATRIX_SHA256=E516540B446CE301D659BB242205AD4D8BCE58EC0271D1D07C6425854AC80010

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "if [ \"${SENIOR_MANAGE_AUTO_BOOTSTRAP:-true}\" = \"true\" ]; then java -Dsenior.manage.migrationsDirectory=/app/migrations -Dsenior.manage.permissionMatrixPath=/app/config/permission-matrix-approved.csv -cp '/app/classes:/app/dependency/*' infrastructure.bootstrap.ContainerBootstrap; fi && exec java -Dsenior.manage.migrationsDirectory=/app/migrations -cp '/app/classes:/app/dependency/*' presentation.SeniorManageApiServer"]

