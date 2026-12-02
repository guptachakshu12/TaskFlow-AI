
from pathlib import Path

from langchain_community.vectorstores import Chroma
from langchain_google_genai import GoogleGenerativeAIEmbeddings

BACKEND_DIR = Path(__file__).resolve().parents[1]
CHROMA_PATH = str(BACKEND_DIR / "chroma_db")


def get_vector_store():
    embeddings = GoogleGenerativeAIEmbeddings(
        model="models/gemini-embedding-001"
    )

    return Chroma(
        persist_directory=CHROMA_PATH,
        embedding_function=embeddings
    )


def add_documents(documents, ids):
    if not documents:
        return

    vector_store = get_vector_store()

    vector_store.add_documents(
        documents=documents,
        ids=ids
    )


def search_documents(
    query,
    manager_id=None,
    employee_id=None,
    k=5
):
    vector_store = get_vector_store()

    filters = {}

    if manager_id is not None:
        filters["manager_id"] = manager_id

    if employee_id is not None:
        filters["employee_id"] = employee_id

    results = vector_store.similarity_search(
        query=query,
        k=k,
        filter=filters if filters else None
    )

    return results
