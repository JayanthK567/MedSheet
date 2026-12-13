import { useState, type ChangeEvent, type DragEvent } from 'react';
import { Upload, FileText, Sparkles, Languages } from 'lucide-react';
import { SUPPORTED_LANGUAGES, type OutputLanguage } from '../types/prescription';

interface UploadZoneProps {
  language: OutputLanguage;
  onLanguageChange: (lang: OutputLanguage) => void;
  onExtract: (file: File) => void;
  onLoadSample: () => void;
  isLoading: boolean;
}

export function UploadZone({
  language,
  onLanguageChange,
  onExtract,
  onLoadSample,
  isLoading,
}: UploadZoneProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const loadFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    loadFile(e.target.files?.[0]);
  };

  const handleDragOver = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    if (!isLoading) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isLoading) return;
    loadFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <label
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex min-h-56 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition ${
          isDragging
            ? 'border-teal-600 bg-teal-50/60'
            : 'border-slate-300 bg-slate-50 hover:border-teal-600'
        }`}
      >
        <input
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          disabled={isLoading}
          hidden
        />
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Prescription preview"
            className="max-h-72 max-w-full rounded-lg object-contain"
          />
        ) : (
          <div className="flex flex-col items-center">
            <Upload className="mb-2 text-teal-700" size={36} />
            <p className="font-semibold text-slate-800">
              Drag &amp; drop or click to upload a hospital prescription
            </p>
            <span className="mt-1 text-sm text-slate-500">
              Supports JPG, PNG, or WebP photos
            </span>
          </div>
        )}
      </label>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!selectedFile || isLoading}
            onClick={() => selectedFile && onExtract(selectedFile)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles size={18} />
            {isLoading ? 'Reading handwriting...' : 'Generate Instruction Sheet'}
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={onLoadSample}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileText size={18} />
            Try Sample Data
          </button>
        </div>

        <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm">
          <Languages size={16} className="text-teal-700" />
          <span className="font-medium text-slate-600">Output Language:</span>
          <select
            value={language}
            disabled={isLoading}
            onChange={(e) => onLanguageChange(e.target.value as OutputLanguage)}
            className="cursor-pointer bg-transparent font-semibold text-slate-900 focus:outline-none"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
