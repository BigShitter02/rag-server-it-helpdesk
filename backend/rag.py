
from google import genai
from backend.retriever import search_knowledge_base
from backend.embedding import API_KEY

# Menggunakan API Key Gemini yang sudah ada
client = genai.Client(api_key=API_KEY)

# Model untuk menghasilkan jawaban
GENERATION_MODEL = "gemini-3.5-flash-lite"


def generate_answer(question):

    # 1. Mencari informasi relevan dari Knowledge Base
    search_results = search_knowledge_base(
        question,
        n_results=2
    )

    documents = search_results["documents"][0]

    # 2. Menggabungkan hasil pencarian menjadi konteks
    context = "\n\n".join(documents)

    # 3. Membuat instruksi untuk Gemini
    prompt = f"""
Kamu adalah AI IT Helpdesk Assistant.

Jawab pertanyaan pengguna berdasarkan informasi
dari Knowledge Base berikut.

ATURAN:
1. Gunakan informasi dari Knowledge Base sebagai sumber utama.
2. Jangan mengarang solusi yang tidak tersedia dalam konteks.
3. Jika informasi tidak cukup, sampaikan bahwa informasi
   belum tersedia dalam Knowledge Base.
4. Berikan jawaban dalam Bahasa Indonesia.
5. Gunakan langkah-langkah yang mudah dipahami.

KNOWLEDGE BASE:
{context}

PERTANYAAN PENGGUNA:
{question}

JAWABAN:
"""

    # 4. Mengirim prompt ke Gemini
    response = client.models.generate_content(
        model=GENERATION_MODEL,
        contents=prompt
    )

    return response.text


if __name__ == "__main__":

    question = "Kenapa printer saya tidak bisa mencetak dokumen?"

    print("Pertanyaan:", question)
    print("\nAI sedang menyusun jawaban...\n")

    answer = generate_answer(question)

    print("JAWABAN AI:")
    print(answer)
