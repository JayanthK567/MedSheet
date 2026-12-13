import { useState } from 'react';
import { UploadZone } from './components/UploadZone';
import { InstructionSheet } from './components/InstructionSheet';
import { parsePrescriptionImage } from './services/parsePrescription';
import { SAMPLE_PRESCRIPTION, type PrescriptionData } from './types/prescription';

export function App() {
  const [prescription, setPrescription] = useState<PrescriptionData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExtract = async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      const parsed = await parsePrescriptionImage(file);
      setPrescription(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read prescription.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 pb-16 print:max-w-none print:p-0">
      <header className="mb-6 print:hidden">
        <h1 className="text-3xl font-bold tracking-tight text-teal-700">MedSheet</h1>
        <p className="mt-1 text-slate-600">
          Turn messy hospital prescriptions into clear, printable patient instructions.
        </p>
      </header>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 print:hidden">
          {error}
        </div>
      )}

      {prescription ? (
        <InstructionSheet
          data={prescription}
          onChange={setPrescription}
          onReset={() => {
            setPrescription(null);
            setError(null);
          }}
        />
      ) : (
        <UploadZone
          onExtract={handleExtract}
          onLoadSample={() => {
            setError(null);
            setPrescription(SAMPLE_PRESCRIPTION);
          }}
          isLoading={isLoading}
        />
      )}
    </main>
  );
}

export default App;
