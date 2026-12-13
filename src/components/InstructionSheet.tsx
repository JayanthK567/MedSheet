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
} from 'lucide-react';
import type {
  Medication,
  PatientStat,
  PrescriptionData,
  SuggestedTest,
} from '../types/prescription';

interface InstructionSheetProps {
  data: PrescriptionData;
  onChange: (updated: PrescriptionData) => void;
  onReset: () => void;
}

export function InstructionSheet({ data, onChange, onReset }: InstructionSheetProps) {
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
    const updatedMeds = data.medications.map((med, i) =>
      i === index && med.similarMedication.trim()
        ? { ...med, name: med.similarMedication.trim(), similarMedication: '' }
        : med
    );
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
    const val = med.similarMedication?.trim() || '';
    return (
      med.confidenceScore < 80 &&
      val.length > 0 &&
      val.toLowerCase() !== 'none' &&
      val.toLowerCase() !== 'n/a'
    );
  };

  const getConfidenceBadge = (score: number) => {
    const rounded = Math.round(score);
    if (rounded >= 80) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
          <CheckCircle2 size={14} /> {rounded}% sure
        </span>
      );
    }
    if (rounded >= 50) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
          <AlertTriangle size={14} /> {rounded}% sure
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-800">
        <AlertTriangle size={14} /> {rounded}% sure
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
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm print:shadow-none">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-teal-700 px-2 py-0.5 text-xs font-bold tracking-wide text-white">
                MedSheet
              </span>
              <h2 className="text-xl font-bold text-slate-900">Medication Instruction Sheet</h2>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {data.doctorOrHospital} • {data.date}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 print:hidden">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw size={16} />
              New Scan
            </button>
            <button
              type="button"
              onClick={handlePrintUi}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              <Download size={16} />
              Download PDF
            </button>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">Patient Name</span>
            <input
              value={data.patientName}
              onChange={(e) => onChange({ ...data, patientName: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Diagnosis / Reason
            </span>
            <input
              value={data.diagnosis}
              onChange={(e) => onChange({ ...data, diagnosis: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Overall Duration
            </span>
            <input
              value={data.overallDuration}
              placeholder="Not specified"
              onChange={(e) => onChange({ ...data, overallDuration: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </label>
        </div>

        <div className="mb-5 break-inside-avoid rounded-lg border border-teal-200 bg-teal-50/60 p-3.5">
          <label className="block">
            <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-teal-900">
              <Info size={14} /> Diagnosis Summary
            </span>
            <textarea
              rows={2}
              value={data.diagnosisSummary}
              onChange={(e) => onChange({ ...data, diagnosisSummary: e.target.value })}
              className="w-full rounded-md border border-teal-200 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-teal-600 focus:outline-none print:hidden"
            />
            <div className="hidden whitespace-pre-wrap rounded-md border border-teal-200 bg-white px-3 py-1.5 text-sm text-slate-800 print:block">
              {data.diagnosisSummary}
            </div>
          </label>
        </div>

        <h3 className="mb-3 text-sm font-bold tracking-wide text-slate-700 uppercase">
          New Prescribed Medications
        </h3>

        <div className="space-y-4">
          {data.medications.map((med, idx) => {
            const isLowConfidence = med.confidenceScore < 80;
            const showSimilar = hasSimilarMed(med);

            return (
              <div
                key={idx}
                className={`break-inside-avoid rounded-lg border p-4 ${
                  isLowConfidence
                    ? 'border-amber-300 bg-amber-50/50'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <input
                    value={med.name}
                    onChange={(e) => updateMed(idx, 'name', e.target.value)}
                    className="min-w-60 flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-base font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  {getConfidenceBadge(med.confidenceScore)}
                </div>

                {showSimilar && (
                  <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md border border-amber-300 bg-amber-100/70 px-3 py-2">
                    <span className="text-xs font-semibold text-amber-900">
                      Closest sound-alike:
                    </span>
                    <input
                      value={med.similarMedication}
                      onChange={(e) => updateMed(idx, 'similarMedication', e.target.value)}
                      className="min-w-44 flex-1 rounded border border-amber-300 bg-white px-2 py-1 text-xs font-semibold text-slate-900 focus:border-amber-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => applySimilarMed(idx)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded bg-amber-800 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-amber-900 print:hidden"
                    >
                      <ArrowLeftRight size={12} />
                      Use instead
                    </button>
                  </div>
                )}

                <div className="mb-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">
                      Usually Used For
                    </span>
                    <input
                      value={med.commonUse}
                      onChange={(e) => updateMed(idx, 'commonUse', e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">Dosage</span>
                    <input
                      value={med.dosage}
                      onChange={(e) => updateMed(idx, 'dosage', e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">
                      How to Take / Route
                    </span>
                    <input
                      value={med.route}
                      onChange={(e) => updateMed(idx, 'route', e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">
                      Frequency
                    </span>
                    <input
                      value={med.frequency}
                      onChange={(e) => updateMed(idx, 'frequency', e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">
                      Meal / Timing
                    </span>
                    <input
                      value={med.foodInstruction}
                      onChange={(e) => updateMed(idx, 'foodInstruction', e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-600">
                      Duration
                    </span>
                    <input
                      value={med.duration}
                      onChange={(e) => updateMed(idx, 'duration', e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-teal-600 focus:outline-none"
                    />
                  </label>
                </div>

                <p className="mt-3 text-sm text-slate-700">
                  <strong className="font-semibold">Daily Slots:</strong> {med.timing.join(' • ')}
                </p>

                <label className="mt-2.5 block">
                  <span className="mb-1 block text-xs font-semibold text-slate-600">
                    Complete Usage Details &amp; Notes
                  </span>
                  <textarea
                    rows={2}
                    value={med.usageDetails}
                    onChange={(e) => updateMed(idx, 'usageDetails', e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-teal-600 focus:outline-none print:hidden"
                  />
                  <div className="hidden whitespace-pre-wrap rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 print:block">
                    {med.usageDetails}
                  </div>
                </label>
              </div>
            );
          })}
        </div>

        {data.generalAdvice.length > 0 && (
          <div className="mt-6 break-inside-avoid border-t border-slate-200 pt-5">
            <h3 className="mb-1 flex items-center gap-1.5 text-base font-bold text-slate-900">
              <HeartPulse size={18} className="text-teal-700" />
              Doctor Advice &amp; Supportive Suggestions
            </h3>
            <p className="mb-2.5 text-xs text-slate-500">
              Includes instructions written on the prescription and aligned supportive care tips.
            </p>
            <div className="space-y-2">
              {data.generalAdvice.map((item, i) => (
                <input
                  key={i}
                  value={item}
                  onChange={(e) => updateAdvice(i, e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {data.patientStats.length > 0 && (
        <section className="break-inside-avoid rounded-xl border border-emerald-200 bg-emerald-50/50 p-6 shadow-sm print:shadow-none">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-emerald-950">
              <Activity size={18} className="text-emerald-700" />
              Patient Vitals &amp; Stats
            </h3>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
              Recorded Vitals
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {data.patientStats.map((stat, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-emerald-200 bg-white p-3"
              >
                <input
                  value={stat.label}
                  onChange={(e) => updateStat(idx, 'label', e.target.value)}
                  className="mb-1 w-full text-xs font-semibold text-slate-500 focus:text-emerald-700 focus:outline-none"
                />
                <input
                  value={stat.value}
                  onChange={(e) => updateStat(idx, 'value', e.target.value)}
                  className="w-full text-base font-bold text-slate-900 focus:text-emerald-700 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {data.suggestedTests.length > 0 && (
        <section className="break-inside-avoid rounded-xl border border-sky-200 bg-sky-50/50 p-6 shadow-sm print:shadow-none">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-sky-950">
              <FlaskConical size={18} className="text-sky-700" />
              Suggested Tests &amp; Investigations
            </h3>
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
              {data.suggestedTests.length}{' '}
              {data.suggestedTests.length === 1 ? 'Test' : 'Tests'}
            </span>
          </div>
          <div className="space-y-3">
            {data.suggestedTests.map((test, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-sky-200 bg-white p-3.5"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <input
                    value={test.name}
                    onChange={(e) => updateTest(idx, 'name', e.target.value)}
                    className="min-w-56 flex-1 rounded-md border border-slate-300 px-2.5 py-1 text-sm font-bold text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                  {getConfidenceBadge(test.confidenceScore)}
                </div>
                <input
                  value={test.details}
                  placeholder="Preparation or timing notes"
                  onChange={(e) => updateTest(idx, 'details', e.target.value)}
                  className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 focus:border-sky-600 focus:bg-white focus:outline-none"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {data.medicationHistory.length > 0 && (
        <section className="break-inside-avoid rounded-xl border border-indigo-200 bg-indigo-50/50 p-6 shadow-sm print:shadow-none">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-indigo-950">
              <History size={18} className="text-indigo-700" />
              Patient Medication History (Previous / Ongoing)
            </h3>
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
              Reference Only
            </span>
          </div>
          {/*<p className="mb-3 text-xs text-indigo-800">
            Recorded on the slip as prior or ongoing treatment—kept separate so it is not confused
            with newly prescribed doses.
          </p>*/}
          <div className="space-y-2">
            {data.medicationHistory.map((entry, i) => (
              <input
                key={i}
                value={entry}
                onChange={(e) => updateHistory(i, e.target.value)}
                className="w-full rounded-md border border-indigo-200 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-indigo-600 focus:outline-none"
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
