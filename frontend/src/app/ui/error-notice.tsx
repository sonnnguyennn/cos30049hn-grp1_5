import Box from '@mui/material/Box';
import type { ReactNode } from 'react';

type Props = {
  children: ReactNode;
  className?: string;
};

export default function ErrorNotice({
  children,
  className = 'mt-3 text-rose-800',
}: Props) {
  return (
    <Box component="p" role="alert" className={className}>
      {children}
    </Box>
  );
}
