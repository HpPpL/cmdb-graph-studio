# main.py

import os
import json
from dotenv import load_dotenv
from openai import AsyncOpenAI
from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from utils.prompts import prompts
app = FastAPI()

# ——— ChatGPT API client ——————————————————————————————————————————
class ChatgptAPI:
    def __init__(self, api_key: str):
        self.llm = AsyncOpenAI(api_key=api_key)

    async def make_request(self, system_prompt: str, user_message: str) -> str:
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user",   "content": user_message}
        ]
        resp = await self.llm.chat.completions.create(
            model="gpt-4.1",
            messages=messages,
            max_tokens=10000,
            temperature=0.7,
        )
        return resp.choices[0].message.content.strip()

@app.on_event("startup")
async def startup_event():
    load_dotenv()
    api_key = os.getenv("API_KEY")
    app.state.chat = ChatgptAPI(api_key)

@app.post("/api/chat")
async def chat(request: Request):
    """
    Ожидает JSON { "message": "<user message>" }
    и возвращает JSON { "answer": "<llm ответ>" }
    """
    data = await request.json()
    user_msg = data.get("message", "")
    # system_prompt = (
    #     "Ты — CMDB Graph Designer Assistant. "
    #     "Пользователь будет описывать систему, а ты возвращаешь JSON-структуру "
    #     "двухуровнего графа (types + objects), готовую для визуализации vis.js."
    # )
    system_prompt = prompts['guidelines']
    answer = await app.state.chat.make_request(system_prompt, user_msg)
    return JSONResponse({"answer": answer})
# ————————————————————————————————————————————————————————————————

# Статические файлы
app.mount("/static", StaticFiles(directory="static"), name="static")
app.mount("/templates", StaticFiles(directory="graph_templates/templates"), name="templates")
app.mount("/assets", StaticFiles(directory="graph_templates/assets"), name="assets")

graph_data = {
    "types": [],
    "objects": []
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
    # Чтение файлов в папке templates и assets
    templates_dir = "graph_templates/templates"
    assets_dir = "graph_templates/assets"
    templates = []

    for template_file in os.listdir(templates_dir):
        if template_file.endswith('.json'):
            template_name = template_file.split('.')[0]
            image_file = f"{template_name}.png"
            image_path = os.path.join(assets_dir, image_file)

            if os.path.exists(image_path):
                templates.append({
                    "template": template_file,
                    "image": f"/assets/{image_file}"
                })

    return JSONResponse(templates)

@app.get("/")
async def index():
    return FileResponse("templates/index.html")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
