"""Build LlamaIndex documents with stable IDs and canonical Reddit citations."""

from llama_index.core import Document

if __package__:
    from .reddit_documents import cited_chunks, search_args
else:
    from reddit_documents import cited_chunks, search_args


def load_documents(query: str, subreddit: str = "webdev", limit: int = 10) -> list[Document]:
    return [
        Document(id_=chunk_id, text=markdown, metadata={"source": url})
        for chunk_id, markdown, url in cited_chunks(query, subreddit, limit)
    ]


if __name__ == "__main__":
    args = search_args()
    docs = load_documents(args.query, args.subreddit, args.limit)
    print(f"Loaded {len(docs)} cited documents.")
    for doc in docs:
        print(f"{doc.metadata['source']}\n{doc.text}\n")
