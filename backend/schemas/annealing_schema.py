from typing import List, Literal
from pydantic import BaseModel, Field


class AnnealingBedInput(BaseModel):
    bed_id: str = Field(min_length=1)
    x: float
    y: float
    soil_moisture_pct: float = Field(ge=0, le=100)
    air_temperature_c: float = Field(ge=10, le=45)
    hours_since_watering: float = Field(ge=0, le=120)


class AnnealingOptimizeRequest(BaseModel):
    beds: List[AnnealingBedInput]
    initial_temperature: float = Field(default=20.0, gt=0)
    cooling_rate: float = Field(default=0.997, gt=0, lt=1)
    random_seed: int = Field(default=42, ge=0)
    max_iterations: int = Field(default=2000, ge=1, le=20000)


class ClassifiedBed(BaseModel):
    bed_id: str
    x: float
    y: float
    soil_moisture_pct: float
    air_temperature_c: float
    hours_since_watering: float
    prediction: int
    decision: Literal["Water", "Skip"]
    weighted_sum: float


class RouteStop(BaseModel):
    label: str
    kind: Literal["Dock", "Bed"]
    x: float
    y: float


class IterationPoint(BaseModel):
    iteration: int
    current_distance: float
    best_distance: float


class AnnealingOptimizeResponse(BaseModel):
    dock: RouteStop
    beds: List[ClassifiedBed]
    water_count: int
    skip_count: int
    starting_stops: List[RouteStop]
    best_stops: List[RouteStop]
    starting_distance: float
    best_distance: float
    savings_meters: float
    savings_percent: float
    history: List[IterationPoint]