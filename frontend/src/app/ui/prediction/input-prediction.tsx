"use client";

import { useId, useState, type SubmitEvent } from "react";
import FileUploadOutlinedIcon from "@mui/icons-material/FileUploadOutlined";
import { API_URL } from "@/app/dashboard/api";
import type { Analysis } from "./types";

type Props = {
    completedRows?: number;
    error: string;
    setResult: (result: Analysis | null) => void;
    setError: (error: string) => void;
}

export default function InputPrediction({ completedRows, error, setResult, setError }: Props) {
    const fileInputId = useId();
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);

    async function analyze(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!file || loading) return;
        setLoading(true);
        setResult(null);
        setError("");

        try {
            const body = new FormData();
            body.append("file", file);
            const response = await fetch(`${API_URL}/predict`, {
                method: "POST",
                body,
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(
                    typeof data.detail === "string" ? data.detail : "Analysis failed"
                );
            }
            setResult(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Cannot contact the API");
        } finally {
            setLoading(false);
        }
    }
    return (
        <section className="flex min-w-0 flex-col gap-4 rounded-3xl bg-white p-4 sm:p-5">
            <h2 className="text-xl font-semibold text-gray-900">Manual analysis</h2>
            <div className="grid min-w-0 items-start gap-4 @min-[46rem]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                <section aria-labelledby={`${fileInputId}-help`} className="space-y-2 text-gray-700">
                    <h3 id={`${fileInputId}-help`} className="text-lg font-semibold text-gray-900">What to upload</h3>
                    <p id={`${fileInputId}-formats`}>Every CSV or JSON record needs all 115 precomputed traffic features in model order. For PCAP files, use a compatible feature extractor before uploading.</p>
                    <p>Open <strong>backend/examples/</strong> in the extracted ZIP. <strong>predict_input.csv</strong> and <strong>predict_input.json</strong> contain the same three sample records. Expect <strong>2 benign, 1 malicious</strong>.</p>
                </section>

                <div className="min-w-0">
                    <form onSubmit={analyze} className="grid gap-3">
                        <p className="font-medium text-gray-800">Traffic file</p>
                        <div className="flex min-w-0 items-center gap-2">
                            <input
                                type="file"
                                accept=".csv,.json"
                                aria-label="Traffic CSV or JSON"
                                disabled={loading}
                                onChange={(event) => {
                                    setFile(event.target.files?.[0] ?? null);
                                    setResult(null);
                                    setError("");
                                }}
                                className="peer sr-only"
                                id={fileInputId}
                                aria-describedby={`${fileInputId}-formats ${fileInputId}-name`}
                            />

                            <span id={`${fileInputId}-name`} className="flex min-h-11 min-w-0 flex-1 items-center break-all rounded-xl bg-[#F2F5F4] px-3 py-2 text-gray-700">
                                {file?.name ?? "No file selected"}
                            </span>

                            <label
                                htmlFor={fileInputId}
                                className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#DDF1EA] text-[#127A63] hover:bg-[#BFE5D7] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#127A63]"
                            >
                                <FileUploadOutlinedIcon fontSize="small" aria-hidden="true" />
                                <span className="sr-only">Choose file</span>
                            </label>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                            <button
                                type="submit"
                                disabled={!file || loading}
                                className="min-h-10 w-fit rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white enabled:cursor-pointer enabled:hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading ? "Analyzing..." : "Run analysis"}
                            </button>
                            <span role="status" className="text-sm text-[#0E5F4D]">
                                {completedRows !== undefined && (
                                    <>Analysis complete. {completedRows.toLocaleString()} {completedRows === 1 ? "record" : "records"} processed.</>
                                )}
                            </span>
                        </div>
                    </form>
                    {error && <p role="alert" className="mt-3 text-rose-800">{error}</p>}
                </div>
            </div>
        </section>
    );
}


