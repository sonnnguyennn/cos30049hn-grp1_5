'use client';

import { Box, MenuItem, TextField } from '@mui/material';
import type { Analysis } from './types';

export type Filters = { query: string; prediction: string; match: string };
export const emptyFilters: Filters = {
  query: '',
  prediction: 'all',
  match: 'all',
};
export const menuItemSx = {
  fontSize: '0.875rem',
  '&.Mui-selected, &.Mui-selected:hover': { bgcolor: '#DDF1EA' },
};

export function applyFilters(rows: Analysis['results'], filters: Filters) {
  const query = filters.query.trim().toLowerCase();
  return rows.filter((row) => {
    if (
      query &&
      !row.sample_name.toLowerCase().includes(query) &&
      !String(row.row).includes(query)
    ) {
      return false;
    }
    if (filters.prediction !== 'all' && row.label !== filters.prediction) {
      return false;
    }
    if (filters.match === 'all') return true;
    if (filters.match === 'unknown') return row.correct === null;
    return row.correct === (filters.match === 'correct');
  });
}

export function isFiltered(filters: Filters) {
  return (
    filters.query.trim() !== '' ||
    filters.prediction !== 'all' ||
    filters.match !== 'all'
  );
}

type Props = {
  filters: Filters;
  setFilters: (filters: Filters) => void;
  shown: number;
  total: number;
  onExport: () => void;
};

export default function PredictionFilters({
  filters,
  setFilters,
  shown,
  total,
  onExport,
}: Props) {
  const update = (field: keyof Filters, value: string) =>
    setFilters({ ...filters, [field]: value });

  return (
    <Box
      component="section"
      className="flex min-w-0 flex-col gap-3 rounded-2xl bg-[#F2F5F4] p-4"
      sx={{
        fontFamily: 'inherit',
        color: '#3D3D3D',
        '& .MuiInputBase-root, & .MuiFormLabel-root': {
          fontFamily: 'inherit',
          fontSize: 'var(--text-base)',
        },
        '& .MuiOutlinedInput-root': { bgcolor: 'white', borderRadius: '12px' },
        '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline':
          { borderColor: '#127A63' },
        '& .MuiInputLabel-root.Mui-focused': { color: '#127A63' },
      }}
    >
      <h3 className="text-lg font-semibold">Filter records</h3>
      <TextField
        fullWidth
        size="small"
        label="Search samples"
        placeholder="Sample name or row number"
        value={filters.query}
        onChange={(event) => update('query', event.target.value)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          select
          size="small"
          label="Prediction"
          value={filters.prediction}
          onChange={(event) => update('prediction', event.target.value)}
        >
          <MenuItem value="all" sx={menuItemSx}>
            All predictions
          </MenuItem>
          <MenuItem value="benign" sx={menuItemSx}>
            Benign
          </MenuItem>
          <MenuItem value="malicious" sx={menuItemSx}>
            Malicious
          </MenuItem>
        </TextField>
        <TextField
          select
          size="small"
          label="Ground-truth match"
          value={filters.match}
          onChange={(event) => update('match', event.target.value)}
        >
          <MenuItem value="all" sx={menuItemSx}>
            All records
          </MenuItem>
          <MenuItem value="correct" sx={menuItemSx}>
            Correct
          </MenuItem>
          <MenuItem value="incorrect" sx={menuItemSx}>
            Incorrect
          </MenuItem>
          <MenuItem value="unknown" sx={menuItemSx}>
            No ground truth
          </MenuItem>
        </TextField>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-base">
        <p role="status" className="text-gray-500">
          {shown.toLocaleString()} of {total.toLocaleString()} records · used by
          the charts, table and CSV export
        </p>
        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => setFilters(emptyFilters)}
            className="cursor-pointer font-medium text-[#127A63] hover:text-[#0E5F4D] hover:underline"
          >
            Clear filters
          </button>
          <button
            type="button"
            onClick={onExport}
            disabled={shown === 0}
            className="cursor-pointer font-medium text-[#127A63] hover:text-[#0E5F4D] hover:underline disabled:cursor-default disabled:text-gray-400 disabled:no-underline"
          >
            {isFiltered(filters)
              ? `Export ${shown.toLocaleString()} filtered row${shown === 1 ? '' : 's'} (CSV)`
              : `Export all ${total.toLocaleString()} rows (CSV)`}
          </button>
        </div>
      </div>
    </Box>
  );
}
