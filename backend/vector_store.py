
import chromadb

# Membuat penyimpanan ChromaDB lokal
client = chromadb.PersistentClient(
    path="./chroma_db"
)

# Membuat atau mengambil collection
collection = client.get_or_create_collection(
    name="helpdesk_knowledge",
    metadata={"hnsw:space": "cosine"}
)


def store_embeddings(embedded_chunks):
    if not embedded_chunks:
        print("Tidak ada embedding untuk disimpan.")
        return

    ids = []
    documents = []
    embeddings = []
    metadatas = []

    for chunk in embedded_chunks:
        ids.append(
            f"{chunk['source']}_{chunk['chunk_id']}"
        )

        documents.append(chunk["content"])
        embeddings.append(chunk["embedding"])

        metadatas.append({
            "source": chunk["source"],
            "chunk_id": chunk["chunk_id"]
        })

    collection.upsert(
        ids=ids,
        documents=documents,
        embeddings=embeddings,
        metadatas=metadatas
    )

    print(f"Berhasil menyimpan {len(ids)} chunks ke ChromaDB.")


if __name__ == "__main__":
    print("Vector Store siap digunakan.")
    print("Nama collection:", collection.name)
    print("Jumlah data:", collection.count())

def test_vector_store():
    print("\nMenguji data ChromaDB...")

    results = collection.get(
        include=["documents", "metadatas"]
    )

    print("Total data:", len(results["ids"]))

    for i, document in enumerate(results["documents"]):
        print(f"\nDokumen {i + 1}:")
        print("ID:", results["ids"][i])
        print("Metadata:", results["metadatas"][i])
        print("Isi:", document[:150])


if __name__ == "__main__":
    print("Vector Store siap digunakan.")
    print("Nama collection:", collection.name)
    print("Jumlah data:", collection.count())

    test_vector_store()