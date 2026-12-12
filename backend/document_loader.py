
from pathlib import Path


# Lokasi folder knowledge_base
KNOWLEDGE_BASE_DIR = (
    Path(__file__).resolve().parent.parent
    / "knowledge_base"
)


def load_documents():
    """
    Membaca seluruh file Markdown
    dari folder knowledge_base.
    """

    documents = []

    for file_path in KNOWLEDGE_BASE_DIR.glob("*.md"):

        content = file_path.read_text(
            encoding="utf-8"
        )

        documents.append({
            "source": file_path.name,
            "content": content
        })

    return documents


def chunk_text(text, chunk_size=500, overlap=100):
    """
    Membagi teks menjadi beberapa chunk.
    Setiap chunk memiliki overlap dengan
    chunk sebelumnya.
    """

    if chunk_size <= 0:
        raise ValueError("chunk_size harus lebih dari 0")

    if overlap < 0 or overlap >= chunk_size:
        raise ValueError(
            "overlap harus >= 0 dan lebih kecil dari chunk_size"
        )

    chunks = []

    start = 0

    while start < len(text):

        end = start + chunk_size

        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        start += chunk_size - overlap

    return chunks


def load_and_chunk_documents():
    """
    Membaca dokumen dan membaginya
    menjadi beberapa chunk.
    """

    documents = load_documents()

    all_chunks = []

    for document in documents:

        chunks = chunk_text(document["content"])

        for index, chunk in enumerate(chunks):

            all_chunks.append({
                "source": document["source"],
                "chunk_id": index + 1,
                "content": chunk
            })

    return all_chunks
