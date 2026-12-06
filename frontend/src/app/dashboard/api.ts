import type { Analysis } from '../ui/prediction/types';

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000'
).replace(/\/$/, '');

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export type AnalysisRun = {
  id: number;
  created_at: string;
  summary: Analysis['summary'];
};

export type AnalysisHistory = { items: AnalysisRun[]; total: number };

export async function getAnalyses(
  limit = 10,
  offset = 0,
  signal?: AbortSignal,
): Promise<AnalysisHistory> {
  const data = await requestJson(`/analyses?limit=${limit}&offset=${offset}`, {
    cache: 'no-store',
    signal,
  });
  if (
    !isRecord(data) ||
    !Array.isArray(data.items) ||
    typeof data.total !== 'number'
  ) {
    throw new Error('Unexpected analysis history response');
  }
  return data as AnalysisHistory;
}

export async function getAnalysisReport(id: number): Promise<Analysis> {
  const data = await requestJson(`/analyses/${id}/report`, {
    cache: 'no-store',
  });
  if (
    !isRecord(data) ||
    data.schema_version !== 'traffic_analysis_v2' ||
    !Array.isArray(data.results)
  ) {
    throw new Error('Unexpected analysis report response');
  }
  return data as Analysis;
}

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

export async function requestJson(
  path: string,
  options?: RequestInit,
): Promise<unknown> {
  const response = await fetch(`${API_URL}${path}`, options);
  let data: unknown;

  try {
    data = await response.json();
  } catch {
    throw new ApiRequestError(
      `Expected JSON from the API (HTTP ${response.status})`,
      response.status,
    );
  }

  if (!response.ok) {
    const message = isRecord(data) ? (data.message ?? data.detail) : undefined;
    throw new ApiRequestError(
      typeof message === 'string'
        ? message
        : `Request failed (HTTP ${response.status})`,
      response.status,
    );
  }
  return data;
}
