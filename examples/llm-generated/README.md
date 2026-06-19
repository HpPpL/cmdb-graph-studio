# LLM-generated example graphs

These JSON graphs and preview images are **not used at runtime** — they are a small
benchmark showing how different LLMs (Claude, DeepSeek, Grok) generate CMDB graphs
from the same prompts. Each folder mirrors the structure of `graph_templates/`:

```
<model>/
├── templates/   # generated graph JSON
└── assets/      # rendered preview images
```

To try one, open the app and use **Импорт** (Import) to load any `templates/*.json`
file. The curated, app-facing templates live in `../../graph_templates/`.
