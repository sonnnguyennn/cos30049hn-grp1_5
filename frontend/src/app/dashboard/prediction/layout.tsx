import AnalysisSwitch from '@/app/ui/prediction/analysis-switch';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <header>
        <h1 className="text-3xl font-semibold text-gray-900">Prediction</h1>
        <p className="mt-1 text-gray-600">
          Classify saved network records as benign or malicious.
        </p>
      </header>
      <AnalysisSwitch />
      {children}
    </div>
  );
}
