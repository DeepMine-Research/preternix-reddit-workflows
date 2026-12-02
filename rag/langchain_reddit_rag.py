"""Build LangChain documents with stable IDs and canonical Reddit citations."""

from langchain_core.documents import Document

if __package__:
    from .reddit_documents import cited_chunks, search_args
else:
    from reddit_documents import cited_chunks, search_args


def load_documents(query: str, subreddit: str = "webdev", limit: int = 10) -> list[Document]:
    return [
        Document(id=chunk_id, page_content=markdown, metadata={"source": url})
        for chunk_id, markdown, url in cited_chunks(query, subreddit, limit)
    ]


if __name__ == "__main__":
    args = search_args()
    docs = load_documents(args.query, args.subreddit, args.limit)
    print(f"Loaded {len(docs)} cited documents.")
    for doc in docs:
        print(f"{doc.metadata['source']}\n{doc.page_content}\n")
