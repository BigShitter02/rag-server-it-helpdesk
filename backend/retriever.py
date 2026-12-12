
from backend.embedding import generate_embeddings
from backend.document_loader import load_and_chunk_documents
from backend.vector_store import collection


def search_knowledge_base(question, n_results=2):

    # Mengubah pertanyaan menjadi embedding
    question_data = [{
        "source": "user_question",
        "chunk_id": 1,
        "content": question
    }]

    embedded_question = generate_embeddings(question_data)

    query_vector = embedded_question[0]["embedding"]

    # Mencari dokumen paling relevan
    results = collection.query(
        query_embeddings=[query_vector],
        n_results=n_results
    )

    return results


if __name__ == "__main__":

    question = "Kenapa printer saya tidak bisa mencetak dokumen?"

    print("Pertanyaan:", question)
    print("\nMencari Knowledge Base...")

    results = search_knowledge_base(question)

    for i, document in enumerate(results["documents"][0]):

        print(f"\nHasil {i + 1}")
        print("Dokumen:", document)
        print("Metadata:", results["metadatas"][0][i])
        print("Jarak:", results["distances"][0][i])
