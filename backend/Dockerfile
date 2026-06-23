# BMS 백엔드 Docker 이미지 빌드 설정
FROM python:3.11-slim
WORKDIR /app

# 시스템 의존성 설치 (bcrypt 빌드용)
RUN apt-get update && apt-get install -y --no-install-recommends gcc libpq-dev && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
