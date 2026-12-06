'use client';

import { useMemo, useState } from 'react';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
} from '@mui/material';
import { menuItemSx } from './prediction-filters';
import type { Analysis, TrafficLabel } from './types';

type SortField = 'row' | 'sample_name' | 'score' | 'confidence';

function Label({ label }: { label: TrafficLabel | null }) {
  if (label === null)
    return <span className="text-gray-400">Not provided</span>;
  return (
    <span
      className={`inline-block rounded-lg px-3 py-1 font-medium ${label === 'benign' ? 'bg-[#DDF1EA] text-[#127A63]' : 'bg-red-50 text-red-700'}`}
    >
      {label === 'benign' ? 'Benign' : 'Malicious'}
    </span>
  );
}

export default function PredictionTable({
  rows,
  total,
  threshold,
}: {
  rows: Analysis['results'];
  total: number;
  threshold: number;
}) {
  const [sort, setSort] = useState<{ field: SortField; direction: number }>({
    field: 'row',
    direction: 1,
  });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const sorted = useMemo(
    () =>
      [...rows].sort((a, b) => {
        const difference =
          sort.field === 'sample_name'
            ? a.sample_name.localeCompare(b.sample_name, undefined, {
                numeric: true,
              })
            : a[sort.field] - b[sort.field];
        return difference * sort.direction || a.row - b.row;
      }),
    [rows, sort],
  );

  const currentPage = Math.min(
    page,
    Math.max(0, Math.ceil(sorted.length / rowsPerPage) - 1),
  );
  const visible = sorted.slice(
    currentPage * rowsPerPage,
    (currentPage + 1) * rowsPerPage,
  );

  function sortBy(field: SortField) {
    setSort({ field, direction: sort.field === field ? -sort.direction : 1 });
    setPage(0);
  }

  return (
    <Box
      component="section"
      className="min-w-0 overflow-hidden rounded-3xl border border-[#E3EBE7]"
      sx={{
        fontFamily: 'inherit',
        color: '#3D3D3D',
        '& .MuiTableCell-root, & .MuiInputBase-root, & .MuiFormLabel-root, & .MuiTablePagination-root, & .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows':
          { fontFamily: 'inherit', fontSize: 'var(--text-sm)' },
        '& .MuiOutlinedInput-root': { bgcolor: 'white', borderRadius: '12px' },
        '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline':
          { borderColor: '#127A63' },
        '& .MuiInputLabel-root.Mui-focused': { color: '#127A63' },
      }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 bg-[#F2F5F4] p-4">
        <h3 className="text-lg font-semibold">Individual predictions</h3>
        <p role="status" className="text-base text-gray-500">
          {rows.length.toLocaleString()} of {total.toLocaleString()} records
          match the filters
        </p>
      </div>

      <TableContainer
        sx={{ maxHeight: 560 }}
        tabIndex={0}
        role="region"
        aria-label="Individual predictions table"
      >
        <Table
          stickyHeader
          sx={{
            minWidth: 860,
            '& .MuiTableCell-root': { borderColor: '#E3EBE7', px: 2, py: 1.5 },
            '& .MuiTableCell-head': {
              bgcolor: '#EDF5F1',
              fontWeight: 600,
              whiteSpace: 'nowrap',
            },
            '& .MuiTableSortLabel-root.Mui-active, & .MuiTableSortLabel-root.Mui-active .MuiTableSortLabel-icon':
              { color: '#127A63' },
            '& .MuiTableRow-root:hover': { bgcolor: '#F0F8F4' },
          }}
        >
          <caption className="sr-only">
            Predictions, scores, confidence and ground truth
          </caption>
          <TableHead>
            <TableRow>
              <TableCell
                sortDirection={
                  sort.field === 'sample_name'
                    ? sort.direction === 1
                      ? 'asc'
                      : 'desc'
                    : false
                }
              >
                <TableSortLabel
                  active={sort.field === 'sample_name'}
                  direction={
                    sort.field === 'sample_name' && sort.direction === -1
                      ? 'desc'
                      : 'asc'
                  }
                  onClick={() => sortBy('sample_name')}
                >
                  Sample
                </TableSortLabel>
              </TableCell>
              <TableCell>Prediction</TableCell>
              {(['score', 'confidence'] as const).map((field) => (
                <TableCell
                  key={field}
                  sortDirection={
                    sort.field === field
                      ? sort.direction === 1
                        ? 'asc'
                        : 'desc'
                      : false
                  }
                >
                  <TableSortLabel
                    active={sort.field === field}
                    direction={
                      sort.field === field && sort.direction === -1
                        ? 'desc'
                        : 'asc'
                    }
                    onClick={() => sortBy(field)}
                  >
                    {field === 'score' ? 'Malicious score' : 'Confidence'}
                  </TableSortLabel>
                  {field === 'score' && (
                    <span className="block font-normal">
                      Flagged at {threshold * 100}% or higher
                    </span>
                  )}
                </TableCell>
              ))}
              <TableCell>Ground truth</TableCell>
              <TableCell>Match</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.map((row) => (
              <TableRow key={row.row}>
                <TableCell component="th" scope="row">
                  <span className="block max-w-56 break-words font-medium">
                    {row.sample_name}
                  </span>
                  <span className="mt-1 block text-sm text-gray-600">
                    Row {row.row.toLocaleString()}
                  </span>
                </TableCell>
                <TableCell>
                  <Label label={row.label} />
                </TableCell>
                <TableCell sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {(row.score * 100).toFixed(4)}%
                </TableCell>
                <TableCell sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {(row.confidence * 100).toFixed(4)}%
                </TableCell>
                <TableCell>
                  <Label label={row.ground_truth} />
                </TableCell>
                <TableCell
                  sx={{
                    color:
                      row.correct === null
                        ? '#9CA3AF'
                        : row.correct
                          ? '#127A63'
                          : '#B43C3C',
                  }}
                >
                  {row.correct === null
                    ? '—'
                    : row.correct
                      ? 'Correct'
                      : 'Incorrect'}
                </TableCell>
              </TableRow>
            ))}
            {visible.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} sx={{ py: 5, textAlign: 'center' }}>
                  No matching records
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={sorted.length}
        page={currentPage}
        rowsPerPage={rowsPerPage}
        rowsPerPageOptions={[10, 25, 50, 100]}
        showFirstButton
        showLastButton
        slotProps={{ menuItem: { sx: menuItemSx } }}
        onPageChange={(_, nextPage) => setPage(nextPage)}
        onRowsPerPageChange={(event) => {
          setRowsPerPage(Number(event.target.value));
          setPage(0);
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
  );
}
