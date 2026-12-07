# ขั้นที่ 1: compile โค้ด (image นี้มี Go ครบ แต่ใหญ่)
FROM golang:1.27.4-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /app .

# ขั้นที่ 2: image ที่ใช้รันจริง มีแค่ไฟล์โปรแกรม
FROM alpine:3.22
COPY --from=build /app /app
USER nobody
CMD ["/app"]
