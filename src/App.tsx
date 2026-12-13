import { useState } from 'react';
import { UploadZone } from './components/UploadZone';
import { InstructionSheet } from './components/InstructionSheet';
import {
  parsePrescriptionImage,
  translatePrescription,
} from './services/parsePrescription';
import {
  SAMPLE_PRESCRIPTION,
  type OutputLanguage,
  type PrescriptionData,
} from './types/prescription';

export function App() {
  const [prescription, setPrescription] = useState<PrescriptionData | null>(null);
  const [language, setLanguage] = useState<OutputLanguage>('English');
  const [isLoading, setIsLoading] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExtract = async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      const parsed = await parsePrescriptionImage(file, language);
      setPrescription(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read prescription.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSample = async () => {
    setError(null);
    if (language === 'English') {
      setPrescription(SAMPLE_PRESCRIPTION);
      return;
    }
    setIsLoading(true);
    try {
      const translated = await translatePrescription(SAMPLE_PRESCRIPTION, language);
      setPrescription(translated);
    } catch {
      setPrescription(SAMPLE_PRESCRIPTION);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLiveLanguageSwitch = async (nextLanguage: OutputLanguage) => {
    setLanguage(nextLanguage);
    if (!prescription) return;
    setIsTranslating(true);
    setError(null);
    try {
      const translated = await translatePrescription(prescription, nextLanguage);
      setPrescription(translated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not translate sheet.');
    } finally {
      setIsTranslating(false);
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
          language={language}
          isTranslating={isTranslating}
          onLanguageChange={handleLiveLanguageSwitch}
          onChange={setPrescription}
          onReset={() => {
            setPrescription(null);
            setError(null);
          }}
        />
      ) : (
        <UploadZone
          language={language}
          onLanguageChange={setLanguage}
          onExtract={handleExtract}
          onLoadSample={handleLoadSample}
          isLoading={isLoading}
        />
      )}
    </main>
  );
}

export default App;
