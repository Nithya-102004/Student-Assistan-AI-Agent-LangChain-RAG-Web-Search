# main.py
from app.agent import create_agent

agent = create_agent()

while True:
    query = input("Ask a question (or type exit): ").strip()
    
    if query.lower() == "exit":
        print("Goodbye!")
        break

    if not query:
        print("Please type a valid question.")
        continue

    try:
        response = agent(query)
        print("Answer:", response)
    except Exception as e:
        print("Error:", e)
