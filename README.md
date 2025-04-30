# CMDB Graph Designer
Интерактивное веб-приложение для проектирования и визуализации CMDB-графов (типов и объектов) с возможностью автоматической генерации шаблонов через LLM-чат.

Интерфейс приложения |
--- |
<img width="1400" alt="image" src="https://github.com/user-attachments/assets/84e3b497-aa29-498b-89b9-0308349700e8" /> | 

## Особенности
+ Двухуровневая модель:

1. Граф типов (наследование, структура атрибутов, допустимые связи)

2. Граф объектов (экземпляры, связи по правилам типового графа)

+ Загрузка/сохранение состояния через REST API

+ Импорт/экспорт JSON-шаблонов и графов

+ Встроенный чат с ChatGPT (скрытый системный prompt) для генерации графов в формате vis.js

+ Кнопка «Загрузить в граф» для переноса LLM-JSON в визуализацию

+ Контекстное меню, drag-n-drop редактирование узлов и ребер

+ Makefile для быстрого старта и запуска сервиса

## Содержание репозитория
```txt
.
├── Makefile
├── main.py
├── requirements.txt
├── static/              # CSS, JS и изображения
│   ├── css/
│   ├── js/
│   └── images/
├── templates/           # HTML-шаблон приложения
├── llm_graph_templates/ # JSON-шаблоны и превью-изображения созданные при помощи различных LLM 
└── graph_templates/     # JSON-шаблоны и превью-изображения
    ├── templates/
    └── assets/
```

## Быстрый старт
1. Клонировать репозиторий:

```bash
git clone https://github.com/your-org/cmdb-graph-designer.git
cd cmdb-graph-designer
```


2. Установить зависимости:

```bash
make init-deps
```

3. Создать файл окружения и задать API-ключ OpenAI:

```bash
echo "API_KEY=your_openai_api_key" > .env
```

4. Запустить сервис:

```bash
make run-service
```

5. Открыть в браузере:
```bash
http://localhost:8000
```

## Пример использования:
Окно чата | Обработка запроса | Получение ответа и экспорт его в граф
--- | --- | ---
<img width="826" alt="image" src="https://github.com/user-attachments/assets/6fb3858b-5c5a-450f-8fea-d3e9485d1a53" /> | <img width="819" alt="image" src="https://github.com/user-attachments/assets/5411295b-5c5b-4919-8540-cac878148f47" /> | <img width="678" alt="image" src="https://github.com/user-attachments/assets/97864d93-cd1b-460a-8bbf-a99e1785864f" />

Визуализация и работа с результатом | 
--- |
<img width="1443" alt="image" src="https://github.com/user-attachments/assets/263807c8-4416-4753-bfd2-b505b4202c28" />

P.S. кнопка загрузить появиться только в том случае, если сгенирированный ответ проходит по структуре.
