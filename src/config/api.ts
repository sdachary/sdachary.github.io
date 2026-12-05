// API Configuration
// Worker deployed at: https://portfolio-worker.sdachary-582.workers.dev
export const API_BASE_URL = 'https://portfolio-worker.sdachary-582.workers.dev';

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}