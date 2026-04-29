FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY embed.py .
EXPOSE 8000
CMD ["uvicorn", "embed:app", "--host", "0.0.0.0", "--port", "8000"]
