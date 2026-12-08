#!/usr/bin/env python3
"""Construye o actualiza el grafo AST local de Antigravity (studio/ + scripts/) usando Graphify.
100% determinista (tree-sitter), costo 0 de LLM. Incluye soporte para archivos .jsx de React/Remotion.
"""
import os
from pathlib import Path

_WORKSPACE = Path(__file__).resolve().parent.parent
_MPL_DIR = _WORKSPACE / "graphify-out" / ".mplcache"
_MPL_DIR.mkdir(parents=True, exist_ok=True)
os.environ.setdefault("MPLCONFIGDIR", str(_MPL_DIR))

from graphify.extract import collect_files, extract, extract_js
from graphify.cache import load_cached, save_cached
from graphify.build import build_from_json
from graphify.cluster import cluster, score_all
from graphify.analyze import god_nodes, surprising_connections, suggest_questions
from graphify.report import generate
from graphify.export import to_json
from graphify.wiki import to_wiki


def main() -> None:
    workspace = Path(__file__).resolve().parent.parent
    roots = [
        workspace / "studio" / "server" / "src",
        workspace / "studio" / "client" / "src",
        workspace / "scripts",
    ]

    standard_files: list[Path] = []
    jsx_files: list[Path] = []
    for r in roots:
        if not r.exists():
            continue
        standard_files.extend(collect_files(r))
        jsx_files.extend(
            p for p in r.rglob("*.jsx")
            if not any(part.startswith(".") for part in p.parts) and "node_modules" not in p.parts
        )

    extraction = extract(standard_files) if standard_files else {"nodes": [], "edges": [], "input_tokens": 0, "output_tokens": 0}
    all_nodes = list(extraction.get("nodes", []))
    all_edges = list(extraction.get("edges", []))

    for p in sorted(jsx_files):
        cached = load_cached(p, workspace)
        if cached is not None:
            res = cached
        else:
            res = extract_js(p)
            if "error" not in res:
                save_cached(p, res, workspace)
        all_nodes.extend(res.get("nodes", []))
        all_edges.extend(res.get("edges", []))

    merged = {
        "nodes": all_nodes,
        "edges": all_edges,
        "input_tokens": 0,
        "output_tokens": 0,
    }

    all_code = standard_files + sorted(jsx_files)
    detection = {
        "files": {"code": [str(f.relative_to(workspace)) for f in all_code], "document": [], "paper": [], "image": []},
        "total_files": len(all_code),
        "total_words": sum(len(f.read_text(encoding="utf-8", errors="ignore").split()) for f in all_code),
    }

    G = build_from_json(merged)
    communities = cluster(G)
    cohesion = score_all(G, communities)
    gods = god_nodes(G)
    surprises = surprising_connections(G, communities)
    labels = {cid: f"Community {cid}" for cid in communities}
    questions = suggest_questions(G, communities, labels)

    out = workspace / "graphify-out"
    out.mkdir(exist_ok=True)
    report = generate(
        G,
        communities,
        cohesion,
        labels,
        gods,
        surprises,
        detection,
        {"input": 0, "output": 0},
        "studio+scripts",
        suggested_questions=questions,
    )
    (out / "GRAPH_REPORT.md").write_text(report, encoding="utf-8")
    to_json(G, communities, str(out / "graph.json"))
    to_wiki(G, communities, str(out / "wiki"), community_labels=labels, cohesion=cohesion)

    print(
        f"Graphify OK: {len(all_code)} archivos ({len(jsx_files)} .jsx) -> "
        f"{G.number_of_nodes()} nodos, {G.number_of_edges()} aristas, {len(communities)} comunidades"
    )


if __name__ == "__main__":
    main()
