# Build the API as a static binary (the SQLite driver is pure Go, so CGO is not needed).
FROM golang:1.26-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /out/api ./cmd/api

FROM alpine:3.20
RUN apk add --no-cache ca-certificates tzdata
WORKDIR /app
COPY --from=build /out/api /app/api
COPY migrations /app/migrations
ENV PORT=8080
EXPOSE 8080
CMD ["/app/api"]
