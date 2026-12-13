FROM python:3.13-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

COPY api/requirements-api.txt .

RUN pip install --no-cache-dir -r requirements-api.txt

COPY api/app/ ./api/app/
COPY etl/__init__.py ./etl/
COPY etl/database.py ./etl/

EXPOSE 8000

CMD ["python", "-m", "uvicorn", "api.app.main:app", "--host", "0.0.0.0", "--port", "8000"]