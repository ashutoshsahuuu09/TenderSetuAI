import json


def summarize_document(document_text: str, document_name: str | None = None) -> tuple[str, str]:
    excerpt = " ".join(document_text.split())[:1000]
    summary = f"Document analysis for {document_name or 'tender document'}: {excerpt}"
    result = json.dumps({"key_points": excerpt[:500], "document_name": document_name})
    return summary, result


def make_checklist(requirements: list[str]) -> list[str]:
    defaults = ["Review eligibility criteria", "Prepare technical proposal",
                "Prepare financial bid", "Collect required certificates"]
    return list(dict.fromkeys([item.strip() for item in (requirements or defaults) if item.strip()]))
