// import { Waypoints } from 'lucide-react'
// import { Panel } from '../components/DashboardCard'

// export function Annealing() {
//   return (
//     <>
//       <header className="page-intro">
//         <div className="intro-content">
//           <h1>Simulated Annealing</h1>
//           <p>A workspace for the upcoming greenhouse optimization module.</p>
//         </div>
//         <div className="hero-motif" aria-hidden="true"><Waypoints /></div>
//       </header>
//       <Panel title="Coming soon" subtitle="Simulated Annealing is planned for a future release." icon={Waypoints} />
//     </>
//   )
// }


import { useState, type FormEvent } from 'react'
import {
  Activity,
  AlertCircle,
  Droplet,
  Leaf,
  LoaderCircle,
  MapPin,
  Play,
  Plus,
  RotateCcw,
  Route,
  SlidersHorizontal,
  Sprout,
  Trash2,
  TrendingDown,
  Waypoints,
} from 'lucide-react'
import { MetricCard, Panel } from '../components/DashboardCard'
import { DistanceChart } from '../components/DistanceChart'
import { RouteMap } from '../components/RouteMap'
import { annealingApi } from '../services/annealingApi'
import { requestError } from '../services/perceptronApi'
import { useModel } from '../state/useModel'
import type { AnnealingBedInput, AnnealingOptimizeResponse } from '../types/annealing'
import './Annealing.css'

const PDF_EXAMPLE_BEDS: AnnealingBedInput[] = [
  { bed_id: 'A', x: 6, y: 0, soil_moisture_pct: 22, air_temperature_c: 33, hours_since_watering: 80 },
  { bed_id: 'C', x: 0, y: 8, soil_moisture_pct: 20, air_temperature_c: 34, hours_since_watering: 85 },
  { bed_id: 'B', x: 6, y: 8, soil_moisture_pct: 25, air_temperature_c: 31, hours_since_watering: 75 },
  { bed_id: 'D', x: 4, y: 4, soil_moisture_pct: 60, air_temperature_c: 22, hours_since_watering: 12 },
]

const GREENHOUSE_SAMPLE_BEDS: AnnealingBedInput[] = [
  { bed_id: 'Bed 1', x: 2, y: 8, soil_moisture_pct: 24, air_temperature_c: 31, hours_since_watering: 66 },
  { bed_id: 'Bed 2', x: 9, y: 2, soil_moisture_pct: 19, air_temperature_c: 34, hours_since_watering: 82 },
  { bed_id: 'Bed 3', x: 5, y: 1, soil_moisture_pct: 58, air_temperature_c: 23, hours_since_watering: 15 },
  { bed_id: 'Bed 4', x: 8, y: 9, soil_moisture_pct: 27, air_temperature_c: 30, hours_since_watering: 60 },
  { bed_id: 'Bed 5', x: 1, y: 3, soil_moisture_pct: 21, air_temperature_c: 33, hours_since_watering: 74 },
  { bed_id: 'Bed 6', x: 6, y: 6, soil_moisture_pct: 62, air_temperature_c: 21, hours_since_watering: 10 },
  { bed_id: 'Bed 7', x: 11, y: 7, soil_moisture_pct: 26, air_temperature_c: 32, hours_since_watering: 69 },
  { bed_id: 'Bed 8', x: 4, y: 9, soil_moisture_pct: 49, air_temperature_c: 24, hours_since_watering: 20 },
]

export function Annealing() {
  const { run, training, connection, reportError } = useModel()

  const [initialTemp, setInitialTemp] = useState('20')
  const [coolingRate, setCoolingRate] = useState('0.997')
  const [randomSeed, setRandomSeed] = useState('42')
  const [maxIterations, setMaxIterations] = useState('2000')
  const [beds, setBeds] = useState<AnnealingBedInput[]>(GREENHOUSE_SAMPLE_BEDS)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<AnnealingOptimizeResponse | null>(null)

  const canOptimize = Boolean(run) && !training && connection === 'online' && !busy

  function updateBed(index: number, field: keyof AnnealingBedInput, value: string) {
    setBeds((prev) =>
      prev.map((bed, i) => {
        if (i !== index) return bed
        if (field === 'bed_id') return { ...bed, bed_id: value }
        return { ...bed, [field]: Number(value) }
      }),
    )
    setResult(null)
  }

  function addBed() {
    setBeds((prev) => [
      ...prev,
      {
        bed_id: `Bed ${prev.length + 1}`,
        x: 3,
        y: 5,
        soil_moisture_pct: 25,
        air_temperature_c: 30,
        hours_since_watering: 60,
      },
    ])
    setResult(null)
  }

  function removeBed(index: number) {
    setBeds((prev) => prev.filter((_, i) => i !== index))
    setResult(null)
  }

  function loadPreset(preset: AnnealingBedInput[]) {
    setBeds(preset.map((b) => ({ ...b })))
    setResult(null)
    setError('')
  }

  function resetSettings() {
    setInitialTemp('20')
    setCoolingRate('0.997')
    setRandomSeed('42')
    setMaxIterations('2000')
    setError('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canOptimize) return

    const t0 = Number(initialTemp)
    const alpha = Number(coolingRate)
    const seed = Number(randomSeed)
    const iters = Number(maxIterations)

    if (!Number.isFinite(t0) || t0 <= 0) {
      setError('Initial temperature must be greater than 0.')
      return
    }
    if (!Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
      setError('Cooling rate must be greater than 0 and less than 1.')
      return
    }
    if (!Number.isInteger(seed) || seed < 0) {
      setError('Random seed must be a nonnegative integer.')
      return
    }
    if (!Number.isInteger(iters) || iters < 1 || iters > 20000) {
      setError('Max iterations must be an integer between 1 and 20,000.')
      return
    }
    if (beds.length === 0) {
      setError('Add at least one plant bed.')
      return
    }

    for (const bed of beds) {
      if (!bed.bed_id.trim()) {
        setError('Every bed must have an ID.')
        return
      }
      if (!Number.isFinite(bed.x) || !Number.isFinite(bed.y)) {
        setError(`Invalid coordinates for ${bed.bed_id}.`)
        return
      }
      if (bed.soil_moisture_pct < 0 || bed.soil_moisture_pct > 100) {
        setError(`Soil moisture for ${bed.bed_id} must be between 0 and 100%.`)
        return
      }
      if (bed.air_temperature_c < 10 || bed.air_temperature_c > 45) {
        setError(`Air temperature for ${bed.bed_id} must be between 10 and 45 °C.`)
        return
      }
      if (bed.hours_since_watering < 0 || bed.hours_since_watering > 120) {
        setError(`Hours since watering for ${bed.bed_id} must be between 0 and 120 h.`)
        return
      }
    }

    setBusy(true)
    setError('')
    try {
      const response = await annealingApi.optimize({
        beds,
        initial_temperature: t0,
        cooling_rate: alpha,
        random_seed: seed,
        max_iterations: iters,
      })
      setResult(response)
    } catch (err) {
      reportError(err, run)
      setError(requestError(err, 'Route optimization failed. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const classifiedById = new Map(result?.beds.map((b) => [b.bed_id, b]))

  return (
    <>
      <header className="page-intro">
        <div className="intro-content">
          <span className="intro-label">
            <Waypoints size={15} aria-hidden="true" /> Route Planner
          </span>
          <h1>Simulated Annealing</h1>
          <p>
            Select beds predicted as Water by the trained Perceptron and find a short round-trip route from the dock at (0, 0).
          </p>
        </div>
        <div className="hero-motif" aria-hidden="true">
          <Waypoints />
        </div>
      </header>

      <section aria-labelledby="sa-overview-title">
        <div className="section-heading">
          <h2 id="sa-overview-title">Route summary</h2>
          <span className="data-badge">
            <i />
            {!run
              ? 'Train Perceptron first'
              : result
                ? `${result.water_count} Water · ${result.skip_count} Skip`
                : 'Ready to optimize'}
          </span>
        </div>

        <div className="metrics-grid">
          <MetricCard
            label="Starting Distance"
            value={result ? `${result.starting_distance.toFixed(2)} m` : '—'}
            detail="Initial visit order from Dock"
            icon={MapPin}
          />
          <MetricCard
            label="Best Distance"
            value={result ? `${result.best_distance.toFixed(2)} m` : '—'}
            detail="Shortest route found"
            icon={Route}
          />
          <MetricCard
            label="Savings (Meters)"
            value={result ? `${result.savings_meters.toFixed(2)} m` : '—'}
            detail="Starting minus best distance"
            icon={TrendingDown}
          />
          <MetricCard
            label="Savings (%)"
            value={result ? `${result.savings_percent.toFixed(2)}%` : '—'}
            detail="Percentage distance saved"
            icon={Activity}
          />
        </div>
      </section>

      <div className="two-columns workspace-panels">
        <Panel
          title="Search settings"
          subtitle="Configure Simulated Annealing parameters"
          icon={SlidersHorizontal}
        >
          <form onSubmit={submit}>
            <div className="sa-settings-grid">
              <label>
                Initial temperature
                <input
                  type="number"
                  step="any"
                  min="0.0001"
                  value={initialTemp}
                  onChange={(e) => setInitialTemp(e.target.value)}
                  required
                />
                <span className="sa-hint">Greater than 0 (default: 20)</span>
              </label>

              <label>
                Cooling rate
                <input
                  type="number"
                  step="any"
                  min="0.0001"
                  max="0.999999"
                  value={coolingRate}
                  onChange={(e) => setCoolingRate(e.target.value)}
                  required
                />
                <span className="sa-hint">Between 0 and 1 (default: 0.997)</span>
              </label>

              <label>
                Random seed
                <input
                  type="number"
                  step="1"
                  min="0"
                  value={randomSeed}
                  onChange={(e) => setRandomSeed(e.target.value)}
                  required
                />
                <span className="sa-hint">Nonnegative integer (default: 42)</span>
              </label>

              <label>
                Max iterations
                <input
                  type="number"
                  step="1"
                  min="1"
                  max="20000"
                  value={maxIterations}
                  onChange={(e) => setMaxIterations(e.target.value)}
                  required
                />
                <span className="sa-hint">Integer 1–20,000 (default: 2000)</span>
              </label>
            </div>

            <div className="sa-presets" style={{ marginTop: 12 }}>
              <button type="button" className="sa-secondary" onClick={resetSettings}>
                <RotateCcw size={14} /> Reset Defaults
              </button>
            </div>

            <button className="primary" type="submit" disabled={!canOptimize}>
              {busy ? <LoaderCircle className="spinner" size={17} /> : <Play size={17} />}
              {busy ? 'Optimizing Route…' : 'Optimize Watering Route'}
            </button>

            {error && (
              <p className="form-error" role="alert">
                <AlertCircle size={15} /> {error}
              </p>
            )}

            {!error && !canOptimize && (
              <p className="form-error" role="status">
                <AlertCircle size={15} />
                {connection === 'offline'
                  ? 'API is offline. Start the FastAPI backend first.'
                  : training
                    ? 'Perceptron is currently training…'
                    : 'Train the Perceptron model in the Perceptron tab first.'}
              </p>
            )}
          </form>
        </Panel>

        <Panel
          title="Plant beds & sensor readings"
          subtitle="Perceptron classifies each bed into Water or Skip"
          icon={Sprout}
        >
          <div className="sa-presets">
            <button type="button" className="sa-secondary" onClick={() => loadPreset(GREENHOUSE_SAMPLE_BEDS)}>
              8-Bed Sample
            </button>
            <button type="button" className="sa-secondary" onClick={() => loadPreset(PDF_EXAMPLE_BEDS)}>
              PDF Example (A, B, C, D)
            </button>
            <button type="button" className="sa-secondary" onClick={addBed}>
              <Plus size={14} /> Add Bed
            </button>
          </div>

          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead>
                <tr>
                  <th>Bed</th>
                  <th>x (m)</th>
                  <th>y (m)</th>
                  <th>Moisture %</th>
                  <th>Temp °C</th>
                  <th>Hours</th>
                  <th>Decision</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {beds.map((bed, idx) => {
                  const classified = classifiedById.get(bed.bed_id)
                  return (
                    <tr key={idx}>
                      <td>
                        <input
                          value={bed.bed_id}
                          onChange={(e) => updateBed(idx, 'bed_id', e.target.value)}
                          aria-label="Bed ID"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          step="any"
                          value={bed.x}
                          onChange={(e) => updateBed(idx, 'x', e.target.value)}
                          aria-label="X coordinate"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          step="any"
                          value={bed.y}
                          onChange={(e) => updateBed(idx, 'y', e.target.value)}
                          aria-label="Y coordinate"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="any"
                          value={bed.soil_moisture_pct}
                          onChange={(e) => updateBed(idx, 'soil_moisture_pct', e.target.value)}
                          aria-label="Soil moisture"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min={10}
                          max={45}
                          step="any"
                          value={bed.air_temperature_c}
                          onChange={(e) => updateBed(idx, 'air_temperature_c', e.target.value)}
                          aria-label="Air temperature"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          max={120}
                          step="any"
                          value={bed.hours_since_watering}
                          onChange={(e) => updateBed(idx, 'hours_since_watering', e.target.value)}
                          aria-label="Hours since watering"
                        />
                      </td>
                      <td>
                        {classified ? (
                          <span className={`sa-pill ${classified.decision === 'Water' ? 'water' : 'skip'}`}>
                            {classified.decision === 'Water' ? <Droplet size={11} /> : <Leaf size={11} />}
                            {classified.decision}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="sa-icon-btn"
                          onClick={() => removeBed(idx)}
                          disabled={beds.length <= 1}
                          title="Remove bed"
                          aria-label={`Remove ${bed.bed_id}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <section aria-labelledby="sa-results-title">
        <div className="section-heading">
          <h2 id="sa-results-title">Route visualization & search progress</h2>
        </div>

        <div className="two-columns">
          <Panel
            title="Best route map (x–y)"
            subtitle="Dock at (0, 0), Water beds visited once, Skip beds excluded"
            icon={MapPin}
          >
            {result ? (
              <>
                <RouteMap dock={result.dock} beds={result.beds} bestStops={result.best_stops} />
                <div className="sa-stops-box">
                  <strong>Visit order (with Dock at both ends):</strong>
                  <span>{result.best_stops.map((s) => s.label).join(' → ')}</span>
                </div>
              </>
            ) : (
              <div className="sa-empty">
                Click <strong>Optimize Watering Route</strong> to display the x–y route map and visit order.
              </div>
            )}
          </Panel>

          <Panel
            title="Distance vs. iteration"
            subtitle="Current distance and best distance so far (meters)"
            icon={Activity}
          >
            {result ? (
              <DistanceChart history={result.history} />
            ) : (
              <div className="sa-empty">
                Click <strong>Optimize Watering Route</strong> to plot the Simulated Annealing search progress.
              </div>
            )}
          </Panel>
        </div>
      </section>
    </>
  )
}