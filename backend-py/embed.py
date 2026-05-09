from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

app = FastAPI()

# Configuration du CORS pour permettre au frontend de contacter le microservice
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

model = SentenceTransformer("all-MiniLM-L6-v2")


class EmbedRequest(BaseModel):
    text: str


class EmbedResponse(BaseModel):
    embedding: list[float]
    dimension: int


class SimilarityRequest(BaseModel):
    text_a: str
    text_b: str


class SimilarityResponse(BaseModel):
    score: float
    are_similar: bool


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/embed", response_model=EmbedResponse)
def embed(req: EmbedRequest):
    if not req.text.strip():
        raise HTTPException(status_code=422, detail="text must not be empty")

    vector = model.encode(req.text.strip()).tolist()
    return {"embedding": vector, "dimension": len(vector)}


@app.post("/similarity", response_model=SimilarityResponse)
def similarity(req: SimilarityRequest):
    if not req.text_a.strip() or not req.text_b.strip():
        raise HTTPException(status_code=422, detail="Both texts must be non-empty")

    vec_a = model.encode(req.text_a.strip()).reshape(1, -1)
    vec_b = model.encode(req.text_b.strip()).reshape(1, -1)
    score = float(cosine_similarity(vec_a, vec_b)[0][0])

    return {"score": round(score, 4), "are_similar": score >= 0.85}
