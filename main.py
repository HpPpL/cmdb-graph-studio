# main.py

import os
import logging
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from openai import AsyncOpenAI, OpenAIError
from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse

from utils.prompts import prompts

logger = logging.getLogger("fgraphstudio")

# ——— Configuration (env-overridable) ————————————————————————————————
load_dotenv()
API_KEY = os.getenv("API_KEY")
# Any OpenAI-compatible endpoint works (OpenAI, OpenRouter, Groq, Ollama, …).
# Leave LLM_BASE_URL empty to use the default OpenAI endpoint.
LLM_BASE_URL = os.getenv("LLM_BASE_URL") or None
LLM_MODEL = os.getenv("LLM_MODEL", "gpt-4.1")
LLM_MAX_TOKENS = int(os.getenv("LLM_MAX_TOKENS", "10000"))
LLM_TEMPERATURE = float(os.getenv("LLM_TEMPERATURE", "0.7"))

GRAPH_TEMPLATES_DIR = "graph_templates/templates"
GRAPH_ASSETS_DIR = "graph_templates/assets"


# ——— ChatGPT API client ——————————————————————————————————————————
class ChatgptAPI:
    def __init__(self, api_key: str):
        self.llm = AsyncOpenAI(api_key=api_key, base_url=LLM_BASE_URL)

    async def make_request(self, system_prompt: str, user_message: str) -> str:
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ]
        resp = await self.llm.chat.completions.create(
            model=LLM_MODEL,
            messages=messages,
            max_tokens=LLM_MAX_TOKENS,
            temperature=LLM_TEMPERATURE,
        )
        return resp.choices[0].message.content.strip()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # The chat client is created only when an API key is present. Without it the
    # app still runs (editor, templates, import/export work) and /api/chat
    # returns a clear error instead of crashing.
    app.state.chat = ChatgptAPI(API_KEY) if API_KEY else None
    if app.state.chat is None:
        logger.warning("API_KEY is not set — /api/chat will be unavailable.")
    yield


app = FastAPI(title="FGraphStudio", lifespan=lifespan)


@app.post("/api/chat")
async def chat(request: Request):
    """
    Expects JSON { "message": "<user message>" }
    and returns JSON { "answer": "<llm answer>" }.
    """
    if app.state.chat is None:
        return JSONResponse(
            {"error": "LLM is not configured. Set API_KEY in your .env to enable the chat."},
            status_code=503,
        )

    data = await request.json()
    user_msg = (data.get("message") or "").strip()
    if not user_msg:
        return JSONResponse({"error": "Empty message."}, status_code=400)

    try:
        answer = await app.state.chat.make_request(prompts["guidelines"], user_msg)
    except OpenAIError as exc:
        logger.exception("OpenAI request failed")
        return JSONResponse(
            {"error": f"LLM request failed: {exc.__class__.__name__}"},
            status_code=502,
        )

    return JSONResponse({"answer": answer})


# ——— Static files ————————————————————————————————————————————————
app.mount("/static", StaticFiles(directory="static"), name="static")
app.mount("/templates", StaticFiles(directory=GRAPH_TEMPLATES_DIR), name="templates")
app.mount("/assets", StaticFiles(directory=GRAPH_ASSETS_DIR), name="assets")


# NOTE: graph state is kept in a single in-memory variable. It is intentionally
# simple (single-user demo) and is reset on every restart — see README.
graph_data = {
    "types": [],
    "objects": [],
}


@app.post("/api/save")
async def save_data(request: Request):
    data = await request.json()
    global graph_data
    graph_data = data
    return JSONResponse({"status": "success"})


@app.get("/api/load")
async def load_data():
    return JSONResponse(graph_data)


@app.get("/api/templates")
async def get_templates():
    templates = []
    for template_file in sorted(os.listdir(GRAPH_TEMPLATES_DIR)):
        if not template_file.endswith(".json"):
            continue
        template_name = template_file.rsplit(".", 1)[0]
        image_file = f"{template_name}.png"
        if os.path.exists(os.path.join(GRAPH_ASSETS_DIR, image_file)):
            templates.append({
                "template": template_file,
                "image": f"/assets/{image_file}",
            })
    return JSONResponse(templates)


@app.get("/")
async def index():
    return FileResponse("templates/index.html")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
