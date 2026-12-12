
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.perceptron_routes import router as perceptron_router
from routes.annealing_routes import router as annealing_router


app = FastAPI(
    title="GreenBot AI",
    description="Intelligent Greenhouse Watering Robot API",
    version="1.0.0"
)


# CORS Configuration

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Register Routes

app.include_router(perceptron_router)
app.include_router(annealing_router)



@app.get("/")
def home():
    return {
        "message": "GreenBot AI Backend is running"
    }



