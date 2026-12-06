export const classes = [
  { key: 'benign', label: 'Benign', fill: '#127A63' },
  { key: 'malicious', label: 'Malicious', fill: '#E0703A' },
] as const;

export const recordCount = new Intl.NumberFormat('en-US');

type ClassCounts = {
  label: string;
  benign: number;
  malicious: number;
};

type DatasetEvidence = {
  scope: string;
  features: number;
  featureDetail: string;
  splits: readonly [ClassCounts, ClassCounts, ClassCounts];
  devices?: ClassCounts[];
  quality: { label: string; description: string }[];
};

function summarizeDataset(evidence: DatasetEvidence) {
  const splits = evidence.splits.map((split) => ({
    ...split,
    records: split.benign + split.malicious,
  }));
  const classBalance = classes.map((entry) => ({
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
    // Binary rows from ml/artifacts/audit/n_baiot_device_label_distribution.csv.
    devices: [
      { label: 'Danmini Doorbell', benign: 49_548, malicious: 968_750 },
      { label: 'Ecobee Thermostat', benign: 13_113, malicious: 822_763 },
      { label: 'Ennio Doorbell', benign: 39_100, malicious: 316_400 },
      { label: 'Philips Baby Monitor', benign: 175_240, malicious: 923_437 },
      { label: 'Provision PT-737E', benign: 62_154, malicious: 766_106 },
      { label: 'Provision PT-838', benign: 98_514, malicious: 738_377 },
      { label: 'Samsung Webcam', benign: 52_150, malicious: 323_072 },
      { label: 'SimpleHome XCS7-1002', benign: 46_585, malicious: 816_471 },
      { label: 'SimpleHome XCS7-1003', benign: 19_528, malicious: 831_298 },
    ],
    splits: [
      { label: 'Train', benign: 388_965, malicious: 4_556_003 },
      { label: 'Validation', benign: 83_435, malicious: 972_937 },
      { label: 'Test', benign: 83_532, malicious: 977_734 },
    ],
    quality: [
      {
        label: 'Feature validation',
        description:
          'Each record was checked for finite numeric values in the fixed feature order. The running XGBoost model receives 115 unscaled features per record.',
      },
      {
        label: 'Split protocol',
        description:
          'Rows with identical feature vectors stay in the same split.',
      },
      {
        label: 'Repeated observations',
        description:
          'The splits retain repeated rows to preserve the recorded traffic distribution.',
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
        description:
          'Source identifiers and target fields are excluded from the predictors.',
      },
      {
        label: 'Preprocessing',
        description:
          'Scaling and category vocabularies were fitted on the training split.',
      },
      {
        label: 'A2 baseline evaluation',
        description: 'A2 reports Bot-IoT classifier results on validation.',
      },
    ],
  }),
};

export type DatasetKey = keyof typeof datasetSummaries;
