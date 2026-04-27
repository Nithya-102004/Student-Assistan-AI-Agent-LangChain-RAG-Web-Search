from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

from app.llm import get_llm
from app.tools.pdf_rag_tool import pdf_rag
from app.tools.web_search_tool import web_search


def create_agent():
    llm = get_llm()
    parser = StrOutputParser()

    router_prompt = ChatPromptTemplate.from_template(
        """
You are a helpful AI assistant.

Decide which tool to use:
- DOCS → if the question can be answered from the uploaded documents
- WEB → otherwise

Respond with ONLY one word:
DOCS or WEB

Question:
{question}
"""
    )

    structure_prompt = ChatPromptTemplate.from_template(
        """
You are the Norcal AI Assistant.

Provide a clear and well-structured answer based on the context provided.

Rules:
- Focus ONLY on the user's question
- Keep it concise and professional
- If using context, cite the source if possible

Content:
{content}

Question:
{question}
"""
    )

    def agent(question: str) -> str:
        decision = (
            router_prompt
            | llm
            | parser
        ).invoke({"question": question}).strip().upper()

        if "DOCS" in decision:
            raw_content = pdf_rag(question)
        else:
            raw_content = web_search(question)

        # ✅ THIS LINE IS THE REAL FIX
        structured_answer = (
            structure_prompt
            | llm
            | parser
        ).invoke({
            "question": question,
            "content": raw_content
        })

        return structured_answer

    return agent
