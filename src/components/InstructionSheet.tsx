import {
  Download,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Info,
  History,
  HeartPulse,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import type { Medication, PrescriptionData } from '../types/prescription';

interface InstructionSheetProps {
  data: PrescriptionData;
  onChange: (updated: PrescriptionData) => void;
  onReset: () => void;
}

export function InstructionSheet({ data, onChange, onReset }: InstructionSheetProps) {
  const updateMed = (index: number, field: keyof Medication, value: string) => {
    const updatedMeds = data.medications.map((med, i) =>
      i === index ? { ...med, [field]: value } : med
    );
    onChange({ ...data, medications: updatedMeds });
  };

  const updateHistory = (index: number, value: string) => {
    const updated = data.medicationHistory.map((item, i) => (i === index ? value : item));
    onChange({ ...data, medicationHistory: updated });
  };

  const updateAdvice = (index: number, value: string) => {
    const updated = data.generalAdvice.map((item, i) => (i === index ? value : item));
    onChange({ ...data, generalAdvice: updated });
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

  const hasOverallDuration =
    Boolean(data.overallDuration) &&
    data.overallDuration.trim().toLowerCase() !== 'not specified';

  const handleDownloadPdf = () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const margin = 15;
    const maxWidth = 180;
    let y = 20;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('MedSheet - Patient Medication Instructions', margin, y);
    y += 8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Patient: ${data.patientName}   |   Date: ${data.date}`, margin, y);
    y += 5;
    doc.text(`Source: ${data.doctorOrHospital}`, margin, y);
    y += 5;
    doc.text(`Diagnosis: ${data.diagnosis}`, margin, y);
    y += 5;

    if (hasOverallDuration) {
      doc.text(`Overall Duration: ${data.overallDuration}`, margin, y);
      y += 5;
    }

    if (data.diagnosisSummary) {
      const summaryLines = doc.splitTextToSize(
        `Summary: ${data.diagnosisSummary}`,
        maxWidth
      );
      doc.text(summaryLines, margin, y);
      y += summaryLines.length * 5;
    }

    y += 3;
    doc.setDrawColor(200);
    doc.line(margin, y, 195, y);
    y += 8;

    if (data.medicationHistory.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Patient Medication History (Previous / Ongoing):', margin, y);
      y += 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      data.medicationHistory.forEach((entry) => {
        const lines = doc.splitTextToSize(`• ${entry}`, maxWidth - 2);
        doc.text(lines, margin + 2, y);
        y += lines.length * 5;
      });

      y += 3;
      doc.setDrawColor(220);
      doc.line(margin, y, 195, y);
      y += 7;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Prescribed Medications:', margin, y);
    y += 7;

    data.medications.forEach((med, idx) => {
      if (y > 245) {
        doc.addPage();
        y = 20;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      const title = `${idx + 1}. ${med.name} (${Math.round(med.confidenceScore)}% sure)`;
      doc.text(title, margin, y);
      y += 5.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);

      if (med.commonUse) {
        const useLines = doc.splitTextToSize(
          `Usually used for: ${med.commonUse}`,
          maxWidth - 4
        );
        doc.text(useLines, margin + 4, y);
        y += useLines.length * 5;
      }

      const schedule = `Dose: ${med.dosage}  |  Schedule: ${med.frequency} (${med.timing.join(', ')})  |  ${med.foodInstruction}  |  Duration: ${med.duration}`;
      const scheduleLines = doc.splitTextToSize(schedule, maxWidth - 4);
      doc.text(scheduleLines, margin + 4, y);
      y += scheduleLines.length * 5;

      if (med.notes) {
        const noteLines = doc.splitTextToSize(`Note: ${med.notes}`, maxWidth - 4);
        doc.text(noteLines, margin + 4, y);
        y += noteLines.length * 5;
      }

      y += 4;
    });

    if (data.generalAdvice.length > 0) {
      if (y > 245) {
        doc.addPage();
        y = 20;
      }
      y += 2;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('General Care & Supportive Suggestions:', margin, y);
      y += 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      data.generalAdvice.forEach((tip) => {
        const tipLines = doc.splitTextToSize(`• ${tip}`, maxWidth - 2);
        doc.text(tipLines, margin + 2, y);
        y += tipLines.length * 5;
      });
    }

    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(
      'Generated by MedSheet. Always verify unclear dosages with your prescribing doctor or pharmacist.',
      margin,
      287
    );

    doc.save(`MedSheet-${data.patientName.replace(/\s+/g, '_') || 'Instructions'}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Medication Instruction Sheet</h2>
            <p className="mt-1 text-sm text-slate-500">
              {data.doctorOrHospital} • {data.date}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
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
              onClick={handleDownloadPdf}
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

        <div className="mb-5 rounded-lg border border-teal-200 bg-teal-50/60 p-3.5">
          <label className="block">
            <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-teal-900">
              <Info size={14} /> Diagnosis Summary
            </span>
            <textarea
              rows={2}
              value={data.diagnosisSummary}
              onChange={(e) => onChange({ ...data, diagnosisSummary: e.target.value })}
              className="w-full rounded-md border border-teal-200 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-teal-600 focus:outline-none"
            />
          </label>
        </div>

        <h3 className="mb-3 text-sm font-bold tracking-wide text-slate-700 uppercase">
          New Prescribed Medications
        </h3>

        <div className="space-y-4">
          {data.medications.map((med, idx) => {
            const isLowConfidence = med.confidenceScore < 80;
            return (
              <div
                key={idx}
                className={`rounded-lg border p-4 ${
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

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
                      Meal Timing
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
                {med.notes && <p className="mt-1 text-sm text-slate-600">{med.notes}</p>}
              </div>
            );
          })}
        </div>

        {data.generalAdvice.length > 0 && (
          <div className="mt-6 border-t border-slate-200 pt-5">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-base font-bold text-slate-900">
              <HeartPulse size={18} className="text-teal-700" />
              General Care &amp; Supportive Suggestions
            </h3>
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

      {data.medicationHistory.length > 0 && (
        <section className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-6 shadow-sm">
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
