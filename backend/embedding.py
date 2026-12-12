
import os
from google.genai import types
from dotenv import load_dotenv
from google import genai
from backend.vector_store import store_embeddings
from backend.document_loader import load_and_chunk_documents


# Membaca API Key dari file .env
load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    raise ValueError(
        "GEMINI_API_KEY tidak ditemukan. "
        "Periksa file .env."
    )


# Inisialisasi Gemini
client = genai.Client(api_key=API_KEY)

MODEL_NAME = "gemini-embedding-2"



def generate_embeddings(chunks):
    """
    Mengubah kumpulan chunks menjadi embedding
    menggunakan Gemini Embedding API.
    """

    if not chunks:
        return []

    contents = [
        types.Content(
            parts=[
                types.Part.from_text(text=chunk["content"])
            ]
        )
        for chunk in chunks
    ]

    response = client.models.embed_content(
        model=MODEL_NAME,
        contents=contents
    )

    if not response.embeddings:
        raise RuntimeError(
            "Gemini tidak mengembalikan embedding."
        )

    if len(response.embeddings) != len(chunks):
        raise RuntimeError(
            f"Jumlah embedding ({len(response.embeddings)}) "
            f"tidak sesuai jumlah chunks ({len(chunks)})."
        )

    results = []

    for chunk, embedding in zip(
        chunks,
        response.embeddings
    ):
        results.append({
            "source": chunk["source"],
            "chunk_id": chunk["chunk_id"],
            "content": chunk["content"],
            "embedding": embedding.values
        })

    return results



if __name__ == "__main__":

    print("Memuat dokumen Knowledge Base...")

    chunks = load_and_chunk_documents()

    print("Total chunks:", len(chunks))

    print("\nMengirim chunks ke Gemini...")

    embedded_chunks = generate_embeddings(chunks)
    store_embeddings(embedded_chunks)

    print("Total embedded chunks:", len(embedded_chunks))

    if embedded_chunks:
        first = embedded_chunks[0]

        print("\nSource:", first["source"])
        print("Chunk ID:", first["chunk_id"])

        print(
            "Jumlah dimensi:",
            len(first["embedding"])
        )

        print(
            "5 angka pertama:",
            first["embedding"][:5]
        )

    print("\nEmbedding berhasil dibuat!")
