from ddgs import DDGS



def web_search(question: str) -> str:
    """
    Answer a question using live web search
    """
    results = []

    with DDGS() as ddgs:
        for r in ddgs.text(question, max_results=5):
            results.append(f"{r['title']}\n{r['body']}")

    if not results:
        return "No relevant results found on the web."

    return "\n\n".join(results)
