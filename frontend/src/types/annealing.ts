export interface AnnealingBedInput {
  bed_id: string
  x: number
  y: number
  soil_moisture_pct: number
  air_temperature_c: number
  hours_since_watering: number
}

export interface AnnealingOptimizeRequest {
  beds: AnnealingBedInput[]
  initial_temperature: number
  cooling_rate: number
  random_seed: number
  max_iterations: number
}

export interface ClassifiedBed extends AnnealingBedInput {
  prediction: -1 | 1
  decision: 'Water' | 'Skip'
  weighted_sum: number
}

export interface RouteStop {
  label: string
  kind: 'Dock' | 'Bed'
  x: number
  y: number
}

export interface IterationPoint {
  iteration: number
  current_distance: number
  best_distance: number
}

export interface AnnealingOptimizeResponse {
  dock: RouteStop
  beds: ClassifiedBed[]
  water_count: number
  skip_count: number
  starting_stops: RouteStop[]
  best_stops: RouteStop[]
  starting_distance: number
  best_distance: number
  savings_meters: number
  savings_percent: number
  history: IterationPoint[]
}