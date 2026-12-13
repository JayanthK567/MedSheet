import { useState } from 'react';
import {
  Download,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Info,
  History,
  HeartPulse,
  FlaskConical,
  ArrowLeftRight,
  Activity,
  Languages,
} from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  type Medication,
  type OutputLanguage,
  type PatientStat,
  type PrescriptionData,
  type SuggestedTest,
} from '../types/prescription';
import { SHEET_LABELS } from '../i18n/labels';

interface InstructionSheetProps {
  data: PrescriptionData;
  language: OutputLanguage;
  isTranslating: boolean;
  onLanguageChange: (lang: OutputLanguage) => void;
  onChange: (updated: PrescriptionData) => void;
  onReset: () => void;
}

interface PrintableInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  inputClassName: string;
  printClassName?: string;
  disabled?: boolean;
}

function PrintableInput({
  value,
  onChange,
  placeholder,
  inputClassName,
  printClassName,
  disabled,
}: PrintableInputProps) {
  return (
    <>
      <input
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClassName} print:hidden`}
      />
      <div
        className={`hidden break-words whitespace-pre-wrap print:block ${
          printClassName ?? inputClassName
        }`}
      >
        {value || placeholder || '\u00A0'}
      </div>
    </>
  );
}

interface PrintableTextareaProps {
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  textareaClassName: string;
  disabled?: boolean;
}

function PrintableTextarea({
  value,
  onChange,
  rows = 2,
  textareaClassName,
  disabled,
}: PrintableTextareaProps) {
  return (
    <>
      <textarea
        rows={rows}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`${textareaClassName} print:hidden`}
      />
      <div
        className={`hidden break-words whitespace-pre-wrap print:block ${textareaClassName}`}
      >
        {value || '\u00A0'}
      </div>
    </>
  );
}

export function InstructionSheet({
  data,
  language,
  isTranslating,
  onLanguageChange,
  onChange,
  onReset,
}: InstructionSheetProps) {
  const [selectedChoices, setSelectedChoices] = useState<Record<number, string>>({});
  const t = SHEET_LABELS[language] ?? SHEET_LABELS.English;
  const isRtl = language.startsWith('Arabic') || language.startsWith('Urdu');

  const getCandidateOptions = (med: Medication): string[] => {
    const raw = [
      med.similarMedication,
      ...(med.lasaCandidates || []),
      med.name,
    ];
    const seen = new Set<string>();
    const options: string[] = [];

    for (const item of raw) {
      const trimmed = item?.trim() || '';
      if (
        !trimmed ||
        trimmed.toLowerCase() === 'none' ||
        trimmed.toLowerCase() === 'n/a'
      ) {
        continue;
      }
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        options.push(trimmed);
      }
    }
    return options;
  };

  const getActiveChoice = (index: number, med: Medication, options: string[]): string => {
    const saved = selectedChoices[index];
    if (saved && options.some((opt) => opt.toLowerCase() === saved.toLowerCase())) {
      return saved;
    }
    const alternative = options.find(
      (opt) => opt.toLowerCase() !== med.name.trim().toLowerCase()
    );
    return alternative || options[0] || '';
  };

  const updateStat = (index: number, field: keyof PatientStat, value: string) => {
    const updatedStats = data.patientStats.map((stat, i) =>
      i === index ? { ...stat, [field]: value } : stat
    );
    onChange({ ...data, patientStats: updatedStats });
  };

  const updateMed = (index: number, field: keyof Medication, value: string) => {
    const updatedMeds = data.medications.map((med, i) =>
      i === index ? { ...med, [field]: value } : med
    );
    onChange({ ...data, medications: updatedMeds });
  };

  const applySimilarMed = (index: number) => {
    const updatedMeds = data.medications.map((med, i) => {
      if (i !== index) return med;
      const options = getCandidateOptions(med);
      const chosen = getActiveChoice(index, med, options).trim();
      if (!chosen) return med;

      return {
        ...med,
        name: chosen,
        similarMedication: chosen,
        lasaCandidates: options,
      };
    });
    onChange({ ...data, medications: updatedMeds });
  };

  const updateTest = (index: number, field: keyof SuggestedTest, value: string) => {
    const updatedTests = data.suggestedTests.map((test, i) =>
      i === index ? { ...test, [field]: value } : test
    );
    onChange({ ...data, suggestedTests: updatedTests });
  };

  const updateHistory = (index: number, value: string) => {
    const updated = data.medicationHistory.map((item, i) => (i === index ? value : item));
    onChange({ ...data, medicationHistory: updated });
  };

  const updateAdvice = (index: number, value: string) => {
    const updated = data.generalAdvice.map((item, i) => (i === index ? value : item));
    onChange({ ...data, generalAdvice: updated });
  };

  const hasSimilarMed = (med: Medication) => {
    if (med.confidenceScore >= 80) return false;
    const options = getCandidateOptions(med);
    const hasExplicitSimilar =
      Boolean(med.similarMedication?.trim()) &&
      med.similarMedication.trim().toLowerCase() !== 'none' &&
      med.similarMedication.trim().toLowerCase() !== 'n/a';
    return hasExplicitSimilar || options.length > 1;
  };

  const getConfidenceBadge = (score: number) => {
    const rounded = Math.round(score);
    if (rounded >= 80) {
      return (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
          <CheckCircle2 size={14} /> {rounded}
          {t.sureSuffix}
        </span>
      );
    }
    if (rounded >= 50) {
      return (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
          <AlertTriangle size={14} /> {rounded}
          {t.sureSuffix}
        </span>
      );
    }
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-800">
        <AlertTriangle size={14} /> {rounded}
        {t.sureSuffix}
      </span>
    );
  };

  const handlePrintUi = () => {
    const previousTitle = document.title;
    const safePatient = data.patientName.trim().replace(/\s+/g, '_') || 'Instructions';
    document.title = `MedSheet-${safePatient}`;
    window.print();
    document.title = previousTitle;
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm print:border-slate-300 print:p-4 print:shadow-none">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-teal-700 px-2 py-0.5 text-xs font-bold tracking-wide text-white">
                MedSheet
              </span>
              <h2 className="text-xl font-bold text-slate-900">{t.sheetTitle}</h2>
            </div>
            <p className="mt-1 break-words text-sm text-slate-500">
              {data.doctorOrHospital} • {data.date}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
              <Languages size={15} className="text-teal-700" />
              <select
                value={language}
                disabled={isTranslating}
                onChange={(e) => onLanguageChange(e.target.value as OutputLanguage)}
                aria-label="Output language"
                className="cursor-pointer bg-transparent font-semibold text-slate-900 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              disabled={isTranslating}
              onClick={onReset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RotateCcw size={16} />
              {t.newScan}
            </button>

            <button
              type="button"
              disabled={isTranslating}
              onClick={handlePrintUi}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
            >
              <Download size={16} />
              {t.downloadPdf}
            </button>
          </div>
        </div>

        {isTranslating && (
          <div className="mb-4 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-medium text-teal-800 print:hidden">
            {t.translating}
          </div>
        )}

        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3 print:grid-cols-3">
          <label className="block min-w-0">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              {t.patientName}
            </span>
            <PrintableInput
              value={data.patientName}
              onChange={(val) => onChange({ ...data, patientName: val })}
              inputClassName="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </label>
          <label className="block min-w-0">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              {t.diagnosisReason}
            </span>
            <PrintableInput
              value={data.diagnosis}
              onChange={(val) => onChange({ ...data, diagnosis: val })}
              inputClassName="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </label>
          <label className="block min-w-0">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              {t.overallDuration}
            </span>
            <PrintableInput
              value={data.overallDuration}
              placeholder={t.notSpecified}
              onChange={(val) => onChange({ ...data, overallDuration: val })}
              inputClassName="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </label>
        </div>

        <div className="mb-5 break-inside-avoid rounded-lg border border-teal-200 bg-teal-50/60 p-3.5">
          <label className="block">
            <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-teal-900">
              <Info size={14} /> {t.diagnosisSummary}
            </span>
            <PrintableTextarea
              rows={2}
              value={data.diagnosisSummary}
              onChange={(val) => onChange({ ...data, diagnosisSummary: val })}
              textareaClassName="w-full rounded-md border border-teal-200 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-teal-600 focus:outline-none"
            />
          </label>
        </div>

        <h3 className="mb-3 text-sm font-bold tracking-wide text-slate-700 uppercase">
          {t.newPrescribedMeds}
        </h3>

        <div className="space-y-4">
          {data.medications.map((med, idx) => {
            const isLowConfidence = med.confidenceScore < 80;
            const showSimilar = hasSimilarMed(med);
            const candidateOptions = getCandidateOptions(med);
            const activeChoice = getActiveChoice(idx, med, candidateOptions);

            return (
              <div
                key={idx}
                className={`break-inside-avoid rounded-lg border p-4 ${
                  isLowConfidence
                    ? 'border-amber-300 bg-amber-50/50'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <PrintableInput
                      value={med.name}
                      onChange={(val) => updateMed(idx, 'name', val)}
                      inputClassName="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-base font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  {getConfidenceBadge(med.confidenceScore)}
                </div>

                {isLowConfidence && (showSimilar || med.rawTranscription) && (
                  <div className="mb-3 space-y-2 rounded-md border border-amber-300 bg-amber-100/70 px-3 py-2">
                    {med.rawTranscription && (
                      <p className="text-xs text-amber-950">
                        <strong className="font-semibold">Handwriting strokes:</strong>{' '}
                        <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">
                          {med.rawTranscription}
                        </code>
                      </p>
                    )}

                    {showSimilar && candidateOptions.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-amber-900">
                          {t.closestSoundAlike}
                        </span>
                        <div className="min-w-48 flex-1">
                          <select
                            value={activeChoice}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              setSelectedChoices((prev) => ({ ...prev, [idx]: nextVal }));
                              updateMed(idx, 'similarMedication', nextVal);
                            }}
                            aria-label={t.closestSoundAlike}
                            className="w-full cursor-pointer rounded border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 focus:border-amber-600 focus:outline-none print:hidden"
                          >
                            {candidateOptions.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                          <div className="hidden break-words rounded border border-amber-300 bg-white px-2 py-1 text-xs font-semibold text-slate-900 print:block">
                            {activeChoice}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => applySimilarMed(idx)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded bg-amber-800 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-amber-900 print:hidden"
                        >
                          <ArrowLeftRight size={12} />
                          {t.useInstead}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="mb-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">
                      {t.usuallyUsedFor}
                    </span>
                    <PrintableInput
                      value={med.commonUse}
                      onChange={(val) => updateMed(idx, 'commonUse', val)}
                      inputClassName="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 print:grid-cols-3">
                  <label className="block min-w-0">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">
                      {t.dosage}
                    </span>
                    <PrintableInput
                      value={med.dosage}
                      onChange={(val) => updateMed(idx, 'dosage', val)}
                      inputClassName="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                  <label className="block min-w-0">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">
                      {t.howToTakeRoute}
                    </span>
                    <PrintableInput
                      value={med.route}
                      onChange={(val) => updateMed(idx, 'route', val)}
                      inputClassName="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                  <label className="block min-w-0">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">
                      {t.frequency}
                    </span>
                    <PrintableInput
                      value={med.frequency}
                      onChange={(val) => updateMed(idx, 'frequency', val)}
                      inputClassName="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                  <label className="block min-w-0">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">
                      {t.mealTiming}
                    </span>
                    <PrintableInput
                      value={med.foodInstruction}
                      onChange={(val) => updateMed(idx, 'foodInstruction', val)}
                      inputClassName="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                  <label className="block min-w-0">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">
                      {t.duration}
                    </span>
                    <PrintableInput
                      value={med.duration}
                      onChange={(val) => updateMed(idx, 'duration', val)}
                      inputClassName="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                </div>

                <p className="mt-3 break-words text-sm text-slate-700">
                  <strong className="font-semibold">{t.dailySlots}</strong>{' '}
                  {med.timing.join(' • ')}
                </p>

                <label className="mt-2.5 block">
                  <span className="mb-1 block text-xs font-semibold text-slate-600">
                    {t.completeUsageDetails}
                  </span>
                  <PrintableTextarea
                    rows={2}
                    value={med.usageDetails}
                    onChange={(val) => updateMed(idx, 'usageDetails', val)}
                    textareaClassName="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-teal-600 focus:outline-none"
                  />
                </label>
              </div>
            );
          })}
        </div>

        {data.generalAdvice.length > 0 && (
          <div className="mt-6 border-t border-slate-200 pt-5">
            <h3 className="mb-1 flex items-center gap-1.5 text-base font-bold text-slate-900">
              <HeartPulse size={18} className="text-teal-700" />
              {t.doctorAdviceTitle}
            </h3>
            <p className="mb-2.5 text-xs text-slate-500">{t.doctorAdviceSubtitle}</p>
            <div className="space-y-2">
              {data.generalAdvice.map((item, i) => (
                <div key={i} className="break-inside-avoid">
                  <PrintableInput
                    value={item}
                    onChange={(val) => updateAdvice(i, val)}
                    inputClassName="w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {data.patientStats.length > 0 && (
        <section className="break-inside-avoid rounded-xl border border-emerald-200 bg-emerald-50/50 p-6 shadow-sm print:p-4 print:shadow-none">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-emerald-950">
              <Activity size={18} className="text-emerald-700" />
              {t.patientVitalsTitle}
            </h3>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
              {t.recordedVitalsBadge}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 print:grid-cols-4">
            {data.patientStats.map((stat, idx) => (
              <div
                key={idx}
                className="min-w-0 rounded-lg border border-emerald-200 bg-white p-3"
              >
                <PrintableInput
                  value={stat.label}
                  onChange={(val) => updateStat(idx, 'label', val)}
                  inputClassName="mb-1 w-full text-xs font-semibold text-slate-500 focus:text-emerald-700 focus:outline-none"
                />
                <PrintableInput
                  value={stat.value}
                  onChange={(val) => updateStat(idx, 'value', val)}
                  inputClassName="w-full text-base font-bold text-slate-900 focus:text-emerald-700 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {data.suggestedTests.length > 0 && (
        <section className="rounded-xl border border-sky-200 bg-sky-50/50 p-6 shadow-sm print:p-4 print:shadow-none">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-sky-950">
              <FlaskConical size={18} className="text-sky-700" />
              {t.suggestedTestsTitle}
            </h3>
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
              {data.suggestedTests.length}{' '}
              {data.suggestedTests.length === 1 ? t.testSingular : t.testPlural}
            </span>
          </div>
          <div className="space-y-3">
            {data.suggestedTests.map((test, idx) => (
              <div
                key={idx}
                className="break-inside-avoid rounded-lg border border-sky-200 bg-white p-3.5"
              >
                <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <PrintableInput
                      value={test.name}
                      onChange={(val) => updateTest(idx, 'name', val)}
                      inputClassName="w-full rounded-md border border-slate-300 px-2.5 py-1 text-sm font-bold text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </div>
                  {getConfidenceBadge(test.confidenceScore)}
                </div>
                <PrintableInput
                  value={test.details}
                  placeholder={t.testDetailsPlaceholder}
                  onChange={(val) => updateTest(idx, 'details', val)}
                  inputClassName="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 focus:border-sky-600 focus:bg-white focus:outline-none"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {data.medicationHistory.length > 0 && (
        <section className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-6 shadow-sm print:p-4 print:shadow-none">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-indigo-950">
              <History size={18} className="text-indigo-700" />
              {t.medHistoryTitle}
            </h3>
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
              {t.referenceOnlyBadge}
            </span>
          </div>
          <p className="mb-3 text-xs text-indigo-800">{t.medHistorySubtitle}</p>
          <div className="space-y-2">
            {data.medicationHistory.map((entry, i) => (
              <div key={i} className="break-inside-avoid">
                <PrintableInput
                  value={entry}
                  onChange={(val) => updateHistory(i, val)}
                  inputClassName="w-full rounded-md border border-indigo-200 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
