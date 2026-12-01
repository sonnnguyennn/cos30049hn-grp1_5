import type { Analysis } from '../ui/prediction/types';

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000").replace(/\/$/,"")

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export type FileInfo = {
  filename: string;
  size_bytes: number;
  content_type: string | null;
};

export type AnalysisRun = {
  id: number;
  created_at: string;
  summary: Analysis['summary'];
};

export type AnalysisHistory = { items: AnalysisRun[]; total: number };

export async function getAnalyses(limit = 10, offset = 0, signal?: AbortSignal): Promise<AnalysisHistory> {
  const data = await requestJson(`/analyses?limit=${limit}&offset=${offset}`, { cache: 'no-store', signal });
  if (!isRecord(data) || !Array.isArray(data.items) || typeof data.total !== 'number') {
    throw new Error('Unexpected analysis history response');
  }
  return data as AnalysisHistory;
}

export async function getAnalysisReport(id: number): Promise<Analysis> {
  const data = await requestJson(`/analyses/${id}/report`, { cache: 'no-store' });
  if (!isRecord(data) || data.schema_version !== 'traffic_analysis_v2' || !Array.isArray(data.results)) {
    throw new Error('Unexpected analysis report response');
  }
  return data as Analysis;
}

async function requestJson(
  path: string,
  options?: RequestInit,
): Promise<unknown> {
  const response = await fetch(`${API_URL}${path}`, options);
  let data: unknown;

  try {
    data = await response.json();
  } catch {
    throw new Error(`Expected JSON from the API (HTTP ${response.status})`);
  }

  if (!response.ok) {
    throw new Error(isRecord(data) && typeof data.detail === 'string'
      ? data.detail : `Request failed (HTTP ${response.status})`);
  }
  return data;
}

export async function goonRequest(name:string): Promise<string> {
    const data = await requestJson("/goon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({name})
    });
    if (!isRecord(data) || typeof data.message !== "string") {
    throw new Error("Unexpected gooning response");
  }
    return data.message;
}

export async function inspectFile(file: File): Promise<FileInfo> {
  const formData = new FormData();
  formData.append("file", file);
  const data = await requestJson("/files/inspect", {
    method: "POST",
    body: formData,
  });

  if (
    !isRecord(data) ||
    typeof data.filename !== "string" ||
    typeof data.size_bytes !== "number" ||
    !Number.isInteger(data.size_bytes) ||
    data.size_bytes < 0 ||
    !(typeof data.content_type === "string" || data.content_type === null)
  ) {
    throw new Error("Unexpected file information response");
  }

  return {
    filename: data.filename,
    size_bytes: data.size_bytes,
    content_type: typeof data.content_type === "string" ? data.content_type : null,
  };
}
