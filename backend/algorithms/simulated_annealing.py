import math
import random
from typing import Dict, List, Tuple


Point = Tuple[float, float]


def euclidean_distance(a: Point, b: Point) -> float:
    return math.hypot(a[0] - b[0], a[1] - b[1])


def calculate_route_distance(
    route_indices: List[int],
    coords: List[Point],
    dock: Point = (0.0, 0.0),
) -> float:
    if not route_indices:
        return 0.0

    total = euclidean_distance(dock, coords[route_indices[0]])
    for i in range(len(route_indices) - 1):
        total += euclidean_distance(
            coords[route_indices[i]],
            coords[route_indices[i + 1]],
        )
    total += euclidean_distance(coords[route_indices[-1]], dock)
    return total


def generate_neighbor(route: List[int], rng: random.Random) -> List[int]:
    n = len(route)
    neighbor = route.copy()
    if n < 2:
        return neighbor

    if n >= 4 and rng.random() < 0.5:
        # 2-opt segment reversal
        i, j = sorted(rng.sample(range(n), 2))
        neighbor[i : j + 1] = reversed(neighbor[i : j + 1])
    else:
        # Swap two stops
        i, j = rng.sample(range(n), 2)
        neighbor[i], neighbor[j] = neighbor[j], neighbor[i]

    return neighbor


def run_simulated_annealing(
    water_beds: List[Dict],
    initial_temperature: float = 20.0,
    cooling_rate: float = 0.997,
    random_seed: int = 42,
    max_iterations: int = 2000,
    dock: Point = (0.0, 0.0),
) -> Dict:
    n = len(water_beds)
    coords: List[Point] = [(float(b["x"]), float(b["y"])) for b in water_beds]

    # Starting route follows the order of the selected Water beds
    current_route = list(range(n))
    starting_distance = calculate_route_distance(current_route, coords, dock)

    current_distance = starting_distance
    best_route = current_route.copy()
    best_distance = starting_distance

    history = [
        {
            "iteration": 0,
            "current_distance": round(current_distance, 4),
            "best_distance": round(best_distance, 4),
        }
    ]

    rng = random.Random(random_seed)
    temperature = float(initial_temperature)

    for iteration in range(1, max_iterations + 1):
        if n >= 2 and temperature > 1e-12:
            candidate_route = generate_neighbor(current_route, rng)
            candidate_distance = calculate_route_distance(candidate_route, coords, dock)
            delta = candidate_distance - current_distance

            if delta <= 0 or rng.random() < math.exp(-delta / temperature):
                current_route = candidate_route
                current_distance = candidate_distance

                if current_distance < best_distance:
                    best_route = current_route.copy()
                    best_distance = current_distance

        temperature *= cooling_rate

        history.append(
            {
                "iteration": iteration,
                "current_distance": round(current_distance, 4),
                "best_distance": round(best_distance, 4),
            }
        )

    savings_meters = max(0.0, starting_distance - best_distance)
    savings_percent = (
        (savings_meters / starting_distance) * 100.0
        if starting_distance > 0
        else 0.0
    )

    return {
        "starting_order": [water_beds[i]["bed_id"] for i in range(n)],
        "best_order": [water_beds[i]["bed_id"] for i in best_route],
        "starting_distance": round(starting_distance, 4),
        "best_distance": round(best_distance, 4),
        "savings_meters": round(savings_meters, 4),
        "savings_percent": round(savings_percent, 2),
        "history": history,
    }