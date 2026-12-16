import React, { useCallback, useRef, useState } from "react";
import { Upload } from "lucide-react";
import type { ProcessingState } from "../../types";

interface UploadTabProps {
  onFileSelected: (file: File) => void;
  processing: ProcessingState;
}

const UploadTab: React.FC<UploadTabProps> = ({
  onFileSelected,
  processing,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) onFileSelected(file);
      event.target.value = "";
    },
    [onFileSelected]
  );

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      event.stopPropagation();
      setIsDragging(false);
      const file = event.dataTransfer.files?.[0];
      if (file) onFileSelected(file);
    },
    [onFileSelected]
  );

  const openPicker = useCallback(() => {
    if (!processing.isAnalyzing) inputRef.current?.click();
  }, [processing.isAnalyzing]);

  const dropzoneClasses = [
    "rounded-xl",
    "p-6",
    "mb-4",
    "border-2",
    "border-dashed",
    "transition-colors",
    "cursor-pointer",
    isDragging
      ? "border-purple-400 bg-purple-500/10"
      : "border-slate-700 bg-slate-800 hover:border-purple-500 hover:bg-slate-800/80",
  ].join(" ");

  return (
    <div
      className={dropzoneClasses}
      onDragOver={handleDragOver}
      onDragEnter={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={openPicker}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openPicker();
        }
      }}
    >
      <div className="text-center">
        <Upload
          className={`w-12 h-12 mx-auto mb-3 transition-colors ${
            isDragging ? "text-purple-300" : "text-purple-400"
          }`}
        />
        <h2 className="text-lg font-semibold text-white mb-1">
          {isDragging ? "Solte o arquivo aqui" : "Arraste ou clique para enviar"}
        </h2>
        <p className="text-gray-400 text-xs mb-4">
          Imagens (JPEG, PNG) e PDFs
        </p>

        <input
          ref={inputRef}
          type="file"
          onChange={handleInputChange}
          accept="image/*,.pdf"
          className="hidden"
          disabled={processing.isAnalyzing}
        />
        <span
          onClick={(e) => {
            e.stopPropagation();
            openPicker();
          }}
          className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg inline-flex items-center gap-2 text-sm select-none"
        >
          <Upload className="w-4 h-4" />
          {processing.isAnalyzing ? "Analisando..." : "Escolher Arquivo"}
        </span>
      </div>
    </div>
  );
};

export default UploadTab;
