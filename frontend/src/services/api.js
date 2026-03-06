import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

/**
 * Step 1 — Run calculation (no lead required).
 * Returns a CalculationResult (success_rate, label, salary range, etc.)
 */
export async function calculate(inputs) {
  const { data } = await api.post('/calculate', inputs);
  return data;
}

/**
 * Step 2 — Capture lead + return full result.
 * @param {{ name: string, email: string, inputs: object }} payload
 */
export async function submitLead(payload) {
  const { data } = await api.post('/submit-lead', payload);
  return data;
}

export default api;
