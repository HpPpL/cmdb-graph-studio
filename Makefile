init-deps:
	pip install -r requirements.txt
run-service:
	uvicorn main:app --reload