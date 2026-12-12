import axios from 'axios'
import type { AnnealingOptimizeRequest, AnnealingOptimizeResponse } from '../types/annealing'

const baseURL = import.meta.env.VITE_API_BASE_URL?.trim() || 'http://127.0.0.1:8000'
const client = axios.create({ baseURL, timeout: 30_000 })

export const annealingApi = {
  async optimize(payload: AnnealingOptimizeRequest) {
    return (await client.post<AnnealingOptimizeResponse>('/api/annealing/optimize', payload)).data
  },
}