FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .

RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir -r requirements.txt
    
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"

RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*

COPY embed.py .

EXPOSE 8000

CMD ["uvicorn", "embed:app", "--host", "0.0.0.0", "--port", "8000"]
