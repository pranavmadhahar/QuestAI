import importlib
import sys
from types import ModuleType
from unittest.mock import Mock, call

import pytest


@pytest.fixture
def pipeline_module(monkeypatch):
    """Import the pipeline without initialising external resources."""

    stage_modules = {
        "pipeline.loader": "load_file",
        "pipeline.cleaner": "clean_documents",
        "pipeline.chunker": "build_chunks",
        "pipeline.embedder": "embed_chunks",
        "pipeline.storage": "store_chunks",
    }

    for module_name, function_name in stage_modules.items():
        module = ModuleType(module_name)
        setattr(module, function_name, Mock())
        monkeypatch.setitem(sys.modules, module_name, module)

    return importlib.import_module("pipeline.rag_pipeline")


def test_rag_pipeline_processes_and_stores_chunks(
    pipeline_module,
    monkeypatch,
):
    documents = [object()]
    cleaned_documents = [object()]
    chunks = [object(), object()]
    embeddings = [[0.1], [0.2]]

    load_file = Mock(return_value=documents)
    clean_documents = Mock(return_value=cleaned_documents)
    build_chunks = Mock(return_value=chunks)
    embed_chunks = Mock(return_value=embeddings)
    store_chunks = Mock()

    monkeypatch.setattr(pipeline_module, "load_file", load_file)
    monkeypatch.setattr(pipeline_module, "clean_documents", clean_documents)
    monkeypatch.setattr(pipeline_module, "build_chunks", build_chunks)
    monkeypatch.setattr(pipeline_module, "embed_chunks", embed_chunks)
    monkeypatch.setattr(pipeline_module, "store_chunks", store_chunks)

    result = pipeline_module.run_rag_pipeline(
        "uploads/document.pdf",
        123,
    )

    assert result == 2

    load_file.assert_called_once_with("uploads/document.pdf")
    clean_documents.assert_called_once_with(documents)
    build_chunks.assert_called_once_with(cleaned_documents)
    embed_chunks.assert_called_once_with(chunks)
    store_chunks.assert_called_once_with(chunks, embeddings, 123)


def test_rag_pipeline_stops_when_embedding_fails(
    pipeline_module,
    monkeypatch,
):
    documents = [object()]
    cleaned_documents = [object()]
    chunks = [object(), object()]

    load_file = Mock(return_value=documents)
    clean_documents = Mock(return_value=cleaned_documents)
    build_chunks = Mock(return_value=chunks)
    embed_chunks = Mock(side_effect=RuntimeError("Embedding failed"))
    store_chunks = Mock()

    monkeypatch.setattr(pipeline_module, "load_file", load_file)
    monkeypatch.setattr(pipeline_module, "clean_documents", clean_documents)
    monkeypatch.setattr(pipeline_module, "build_chunks", build_chunks)
    monkeypatch.setattr(pipeline_module, "embed_chunks", embed_chunks)
    monkeypatch.setattr(pipeline_module, "store_chunks", store_chunks)

    with pytest.raises(RuntimeError, match="Embedding failed"):
        pipeline_module.run_rag_pipeline(
            "uploads/document.pdf",
            123,
        )

    load_file.assert_called_once()
    clean_documents.assert_called_once()
    build_chunks.assert_called_once()
    embed_chunks.assert_called_once_with(chunks)
    store_chunks.assert_not_called()
