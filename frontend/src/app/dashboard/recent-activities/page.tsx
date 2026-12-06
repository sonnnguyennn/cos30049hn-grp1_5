'use client';

import ErrorNotice from '@/app/ui/error-notice';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
} from '@mui/material';
import { getAnalyses, getAnalysisReport, type AnalysisHistory } from '../api';
import { downloadAnalysis } from '@/app/ui/prediction/download-analysis';

export default function Page() {
  const [history, setHistory] = useState<AnalysisHistory>({
    items: [],
    total: 0,
  });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState<number | null>(null);
  const [exportError, setExportError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getAnalyses(rowsPerPage, page * rowsPerPage, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setHistory(data);
          setLoading(false);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : 'Cannot load saved analyses',
          );
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [page, rowsPerPage, refresh]);

  function changePage(nextPage: number) {
    setLoading(true);
    setError('');
    setPage(nextPage);
  }

  async function exportRun(id: number) {
    setExporting(id);
    setExportError('');
    try {
      downloadAnalysis(await getAnalysisReport(id));
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : 'Cannot export this analysis',
      );
    } finally {
      setExporting(null);
    }
  }

  return (
    <main className="flex min-w-0 flex-col gap-4">
      <header>
        <h1 className="text-3xl font-semibold text-gray-900">
          Recent Activities
        </h1>
        <p className="mt-1 text-gray-600">
          Use Export JSON to download a saved run’s full report.
        </p>
      </header>
      <Box
        className="min-w-0 overflow-hidden rounded-3xl bg-white"
        sx={{
          '& .MuiTableCell-root, & .MuiTablePagination-root, & .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiInputBase-root':
            { fontFamily: 'inherit', fontSize: 'var(--text-sm)' },
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
          <p role="status" className="text-lg font-semibold text-gray-800">
            {history.total.toLocaleString()} saved analyses
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setLoading(true);
              setError('');
              setExportError('');
              setPage(0);
              setRefresh(refresh + 1);
            }}
            className="cursor-pointer rounded-full bg-[#DDF1EA] px-4 py-2 text-sm font-medium text-[#127A63] hover:bg-[#BFE5D7] disabled:cursor-wait disabled:opacity-50"
          >
            {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>
        {error && (
          <ErrorNotice className="px-6 pb-5 text-red-700">{error}</ErrorNotice>
        )}
        {exportError && (
          <ErrorNotice className="px-6 pb-5 text-red-700">
            {exportError}
          </ErrorNotice>
        )}
        <TableContainer
          sx={{ maxHeight: 650 }}
          tabIndex={0}
          role="region"
          aria-label="Saved analyses"
        >
          <Table
            stickyHeader
            sx={{
              minWidth: 920,
              '& .MuiTableCell-root': {
                px: 2,
                py: 1.5,
                borderColor: '#E3EBE7',
                color: '#3D3D3D',
              },
              '& .MuiTableCell-head': {
                bgcolor: '#EDF5F1',
                fontWeight: 600,
                whiteSpace: 'nowrap',
              },
              '& .MuiTableBody-root .MuiTableRow-root:hover': {
                bgcolor: '#F0F8F4',
              },
            }}
          >
            <caption className="sr-only">
              Saved analysis summaries and report exports
            </caption>
            <TableHead>
              <TableRow>
                <TableCell>Analysis</TableCell>
                <TableCell>Records</TableCell>
                <TableCell>Benign / malicious</TableCell>
                <TableCell>Mean confidence</TableCell>
                <TableCell>Model / processing</TableCell>
                <TableCell>Report</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6}>Loading saved analyses…</TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    Saved analyses could not be loaded. Use Refresh to try
                    again.
                  </TableCell>
                </TableRow>
              ) : (
                history.items.map((run) => (
                  <TableRow key={run.id}>
                    <TableCell component="th" scope="row">
                      <span className="block max-w-64 break-words font-medium">
                        {run.summary.file_name ?? 'Unnamed upload'}
                      </span>
                      <span className="mt-1 block text-sm text-gray-500">
                        Run #{run.id} ·{' '}
                        {new Date(run.created_at).toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      {run.summary.rows.toLocaleString()}
                      <span className="block text-sm text-gray-500">
                        {run.summary.features} features
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-[#127A63]">
                        {run.summary.benign.toLocaleString()}
                      </span>{' '}
                      /{' '}
                      <span
                        className={
                          run.summary.malicious > 0 ? 'text-red-700' : ''
                        }
                      >
                        {run.summary.malicious.toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      {(run.summary.mean_confidence * 100).toFixed(2)}%
                    </TableCell>
                    <TableCell>
                      <span className="block max-w-56 break-words">
                        {run.summary.model.id}
                      </span>
                      <span className="block text-sm text-gray-500">
                        {run.summary.processing_ms.toFixed(2)} ms
                      </span>
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        disabled={exporting !== null}
                        aria-label={`Export analysis ${run.id} for ${run.summary.file_name ?? 'unnamed upload'}`}
                        onClick={() => exportRun(run.id)}
                        className="cursor-pointer whitespace-nowrap rounded-full bg-[#DDF1EA] px-4 py-2 font-medium text-[#127A63] hover:bg-[#BFE5D7] disabled:cursor-wait disabled:opacity-50"
                      >
                        {exporting === run.id ? 'Exporting…' : 'Export JSON'}
                      </button>
                    </TableCell>
                  </TableRow>
                ))
              )}
              {!loading && !error && history.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} sx={{ py: 5 }}>
                    No analyses yet.{' '}
                    <Link
                      href="/dashboard/prediction/manual-analysis"
                      className="text-[#127A63] underline"
                    >
                      Run a manual analysis
                    </Link>{' '}
                    to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={history.total}
          page={page}
          rowsPerPage={rowsPerPage}
          rowsPerPageOptions={[10, 25, 50, 100]}
          showFirstButton
          showLastButton
          disabled={loading || !!error}
          onPageChange={(_, nextPage) => changePage(nextPage)}
          onRowsPerPageChange={(event) => {
            setRowsPerPage(Number(event.target.value));
            changePage(0);
          }}
          sx={{
            bgcolor: '#F2F5F4',
            '& .MuiTablePagination-toolbar': {
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              px: 2,
              py: 1,
            },
            '& .MuiTablePagination-spacer': { display: 'none' },
            '& .MuiTablePagination-actions button': { color: '#127A63' },
            '& .MuiTablePagination-actions button.Mui-disabled': {
              color: '#B5C4BD',
            },
          }}
        />
      </Box>
    </main>
  );
}
