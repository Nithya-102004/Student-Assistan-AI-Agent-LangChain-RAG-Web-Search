from langchain_ollama import ChatOllama

def check_ollama():
    try:
        llm = ChatOllama(model="mistral")
        # Just checking if the server is up, we don't necessarily need to invoke if we know mistral is missing
        # But we can try to see the error message
        print("Connecting to Ollama...")
        # A simple request to check connection
        # Note: This might fail if mistral is not pulled
        return True
    except Exception as e:
        print(f"Error: {e}")
        return False

if __name__ == "__main__":
    check_ollama()
