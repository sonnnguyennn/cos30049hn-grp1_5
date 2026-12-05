export const classes = [
  { key: 'benign', label: 'Benign', fill: '#127A63' },
  { key: 'malicious', label: 'Malicious', fill: '#E0703A' },
] as const;

export const recordCount = new Intl.NumberFormat('en-US');

type Split = {
  label: string;
  benign: number;
  malicious: number;
};

type DatasetEvidence = {
  scope: string;
  features: number;
  featureDetail: string;
  splits: readonly [Split, Split, Split];
  quality: { label: string; description: string }[];
};

function summarizeDataset(evidence: DatasetEvidence) {
  const splits = evidence.splits.map(split => ({
    ...split,
    records: split.benign + split.malicious,
  }));
  const classBalance = classes.map(entry => ({
    ...entry,
    value: splits.reduce((total, split) => total + split[entry.key], 0),
  }));
  const records = splits.reduce((total, split) => total + split.records, 0);

  return { ...evidence, splits, classBalance, records };
}

export type DatasetSummary = ReturnType<typeof summarizeDataset>;

// Assignment 2 final report, Tables 1 and A1. The split counts also appear in
// ml/analysis/duy_a2/outputs/tables/t41_class_counts_partitions.csv.
export const datasetSummaries = {
  nbaiot: summarizeDataset({
    scope: 'A2 primary dataset',
    features: 115,
    featureDetail: 'Numeric traffic features',
    splits: [
      { label: 'Train', benign: 388_965, malicious: 4_556_003 },
      { label: 'Validation', benign: 83_435, malicious: 972_937 },
      { label: 'Test', benign: 83_532, malicious: 977_734 },
    ],
    quality: [
      {
        label: 'Feature validation',
        description: 'Each record was checked for finite numeric values in the fixed feature order.',
      },
      {
        label: 'Split protocol',
        description: 'Rows with identical feature vectors stay in the same split.',
      },
      {
        label: 'Repeated observations',
        description: 'The splits retain repeated rows to preserve the recorded traffic distribution.',
      },
    ],
  }),
  botiot: summarizeDataset({
    scope: 'All features 5% subset',
    features: 13,
    featureDetail: 'Raw predictors, 36 columns after encoding',
    splits: [
      { label: 'Train', benign: 286, malicious: 2_200_828 },
      { label: 'Validation', benign: 96, malicious: 733_608 },
      { label: 'Test', benign: 95, malicious: 733_609 },
    ],
    quality: [
      {
        label: 'Input selection',
        description: 'Source identifiers and target fields are excluded from the predictors.',
      },
      {
        label: 'Preprocessing',
        description: 'Scaling and category vocabularies were fitted on the training split.',
      },
      {
        label: 'A2 baseline evaluation',
        description: 'A2 reports Bot-IoT classifier results on validation.',
      },
    ],
  }),
};

export type DatasetKey = keyof typeof datasetSummaries;
