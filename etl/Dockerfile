FROM python:3.13-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

COPY requirements-etl.txt .

RUN pip install --no-cache-dir -r requirements-etl.txt

COPY . .

CMD ["python", "worker_main.py"]