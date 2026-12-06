const button =
  'rounded-full px-5 py-2.5 text-sm font-semibold enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50';
export const primaryReplayButton = `${button} bg-gray-900 text-white enabled:hover:bg-gray-800`;
export const secondaryReplayButton = `${button} bg-[#DDF1EA] text-[#0E5F4D] enabled:hover:bg-[#BFE5D7]`;

export function replayErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Unexpected request failure';
}
