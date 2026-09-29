"""
main.py

FastAPI application entrypoint.

Responsibilities:
- Initialize the FastAPI application
- Configure middleware
- Register API routers
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.api import health


app = FastAPI()


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(health.router)
