from app.vectorstore import get_retriever


def pdf_rag(question: str) -> str:
    """
    Answer a question using Document-based RAG (PDF, Word, PPT)
    """
    retriever = get_retriever()

    if not retriever:
        return "No documents have been uploaded yet. Please upload a PDF, Word, or PPT file first."

    docs = retriever.invoke(question)

    if not docs:
        return "No relevant information found in the PDF."

    answer = "\n\n".join(
        f"Page {i+1}:\n{doc.page_content}"
        for i, doc in enumerate(docs)
    )

    return answer
