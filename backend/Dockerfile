FROM python:3.12-slim

WORKDIR /app

# Install backend dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend source & bundled sample data
COPY app ./app
COPY sample_data ./sample_data

RUN mkdir -p /app/tmp/uploads /app/tmp/outputs

ENV APP_ENV=production \
    AI_PROVIDER=deterministic

EXPOSE 10000

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-10000}"]
