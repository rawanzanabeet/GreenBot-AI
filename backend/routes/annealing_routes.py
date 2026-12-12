from fastapi import APIRouter, HTTPException

from algorithms.simulated_annealing import run_simulated_annealing
from routes import perceptron_routes
from schemas.annealing_schema import (
    AnnealingOptimizeRequest,
    AnnealingOptimizeResponse,
    ClassifiedBed,
    RouteStop,
)


router = APIRouter(
    prefix="/api/annealing",
    tags=["Simulated Annealing"],
)

DOCK_X = 0.0
DOCK_Y = 0.0


@router.post("/optimize", response_model=AnnealingOptimizeResponse)
def optimize_route(request: AnnealingOptimizeRequest):
    current_model = perceptron_routes.model

    if current_model is None:
        raise HTTPException(
            status_code=400,
            detail="Train the model first.",
        )

    classified_beds = []
    water_beds = []
    beds_by_id = {}

    for bed in request.beds:
        pred = perceptron_routes.make_prediction(current_model, bed)
        item = ClassifiedBed(
            bed_id=bed.bed_id,
            x=bed.x,
            y=bed.y,
            soil_moisture_pct=bed.soil_moisture_pct,
            air_temperature_c=bed.air_temperature_c,
            hours_since_watering=bed.hours_since_watering,
            prediction=pred["prediction"],
            decision=pred["decision"],
            weighted_sum=pred["weighted_sum"],
        )
        classified_beds.append(item)
        beds_by_id[bed.bed_id] = item
        if pred["prediction"] == 1:
            water_beds.append({"bed_id": bed.bed_id, "x": bed.x, "y": bed.y})

    sa_result = run_simulated_annealing(
        water_beds=water_beds,
        initial_temperature=request.initial_temperature,
        cooling_rate=request.cooling_rate,
        random_seed=request.random_seed,
        max_iterations=request.max_iterations,
        dock=(DOCK_X, DOCK_Y),
    )

    dock_stop = RouteStop(label="Dock", kind="Dock", x=DOCK_X, y=DOCK_Y)

    def build_stops(order):
        if not order:
            return [dock_stop, dock_stop]
        middle = [
            RouteStop(
                label=bed_id,
                kind="Bed",
                x=beds_by_id[bed_id].x,
                y=beds_by_id[bed_id].y,
            )
            for bed_id in order
        ]
        return [dock_stop, *middle, dock_stop]

    return AnnealingOptimizeResponse(
        dock=dock_stop,
        beds=classified_beds,
        water_count=len(water_beds),
        skip_count=len(classified_beds) - len(water_beds),
        starting_stops=build_stops(sa_result["starting_order"]),
        best_stops=build_stops(sa_result["best_order"]),
        starting_distance=sa_result["starting_distance"],
        best_distance=sa_result["best_distance"],
        savings_meters=sa_result["savings_meters"],
        savings_percent=sa_result["savings_percent"],
        history=sa_result["history"],
    )