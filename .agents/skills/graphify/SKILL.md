---
name: graphify
description: Construye y consulta un grafo de conocimiento local (AST con tree-sitter + NetworkX) sobre el código y documentación del proyecto para ahorrar tokens y mapear dependencias en Antigravity. Usar cuando se explore arquitectura de studio/ o scripts/, se busquen conexiones entre módulos o se quiera actualizar graphify-out/.
---

# Graphify (Adaptado para Antigravity en Windows)

Convierte carpetas de código (`studio/`, `scripts/`) y documentación (`.md`) en un grafo consultable localmente sin depender de Claude Code ni de instalaciones globales.

> **Entorno Python aislado oficial:** `c:\Users\hp\Videos\Antigravity\tools\graphify\.venv\Scripts\python.exe`  
> **Salida del grafo:** `graphify-out/` (`GRAPH_REPORT.md`, `graph.json`, `wiki/index.md` con `--wiki`).

---

## Reglas de Seguridad y Entorno (Windows / Antigravity)
1. **NO ejecutar** `graphify install`, `graphify claude install` ni `pip install --break-system-packages` (apuntan a `~/.claude/` y al Python global).
2. Usar siempre el Python del entorno virtual aislado `tools/graphify/.venv/Scripts/python.exe`.
3. Para código (`.js`, `.jsx`, `.py`, `.ts`), usar primero la **extracción AST local (`tree-sitter`)**, que es 100% determinista y tiene **costo 0 de LLM**.
4. Solo procesar documentos/imágenes con subagentes (`invoke_subagent`) cuando el usuario pida explícitamente incluir docs/media (`--include-docs`).
5. **No inventar aristas:** respetar las etiquetas `EXTRACTED`, `INFERRED` y `AMBIGUOUS`.

---

## Flujo 1: Construir o Reconstruir el Grafo de Código (Local, Costo 0 LLM)

Para indexar `studio/server/src`, `studio/client/src` (incluyendo `.jsx` de React/Remotion) y `scripts/` sin usar llamadas a modelos:

```powershell
tools\graphify\.venv\Scripts\python.exe scripts\build_graphify.py
```

---

## Flujo 2: Consultar el Grafo (Ahorro de Tokens)

### Opción A — Sin MCP (Lectura directa o CLI puntual)
1. Leer primero `graphify-out/GRAPH_REPORT.md` o `graphify-out/wiki/index.md` con `read_file` antes de buscar archivos a ciegas.
2. Para consultar nodos/vecinos o ruta más corta desde CLI sin cargar archivos crudos:
```powershell
$py = "c:\Users\hp\Videos\Antigravity\tools\graphify\.venv\Scripts\python.exe"
& $py -c "
import json, networkx as nx
from networkx.readwrite import json_graph
from pathlib import Path
G = json_graph.node_link_graph(json.loads(Path('graphify-out/graph.json').read_text(encoding='utf-8')), edges='links')
term = 'TERMINO'.lower()
for nid, d in G.nodes(data=True):
    if term in d.get('label','').lower() or term in d.get('source_file','').lower():
        print(d.get('label', nid), '->', d.get('source_file',''), '| grado:', G.degree(nid))
"
```

### Opción B — Servidor MCP Local (`graphify.serve`)
Si el servidor MCP `graphify` está configurado en `~/.gemini/config/mcp_config.json`:
```json
{
  "mcpServers": {
    "graphify": {
      "command": "c:\\Users\\hp\\Videos\\Antigravity\\tools\\graphify\\.venv\\Scripts\\python.exe",
      "args": ["-m", "graphify.serve", "c:\\Users\\hp\\Videos\\Antigravity\\graphify-out\\graph.json"]
    }
  }
}
```
Expone 7 herramientas locales de solo lectura sobre `graph.json`: `query_graph`, `get_node`, `get_neighbors`, `get_community`, `god_nodes`, `graph_stats`, `shortest_path`.
