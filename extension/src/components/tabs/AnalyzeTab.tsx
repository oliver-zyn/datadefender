import React from "react";
import { FileImage, FileText, Eye, EyeOff } from "lucide-react";
import type { FileMetadata, ProcessingState } from "../../types";
import { isImageFile } from "../../lib/fileHelpers";
import LoadingSpinner from "../ui/LoadingSpinner";
import MetadataViewer from "../ui/MetadataViewer";

interface AnalyzeTabProps {
  file: File;
  originalMetadata: FileMetadata;
  processing: ProcessingState;
  showMetadata: boolean;
  setShowMetadata: (show: boolean) => void;
  sensitiveKeys: string[];
  hasSensitiveData: boolean;
  onSanitize: () => void;
}

const AnalyzeTab: React.FC<AnalyzeTabProps> = ({
  file,
  originalMetadata,
  processing,
  showMetadata,
  setShowMetadata,
  sensitiveKeys,
  hasSensitiveData,
  onSanitize,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
        <div className="flex items-center gap-3 mb-3">
          {isImageFile(file) ? (
            <FileImage className="w-6 h-6 text-blue-400 flex-shrink-0" />
          ) : (
            <FileText className="w-6 h-6 text-red-400 flex-shrink-0" />
          )}
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">
              {file.name}
            </h3>
            <p className="text-gray-400 text-xs">
              {file.type} • {(file.size / 1024).toFixed(2)} KB
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowMetadata(!showMetadata)}
          className="flex items-center gap-2 text-purple-400 hover:text-purple-300 transition-colors text-sm"
          disabled={processing.isAnalyzing}
        >
          {showMetadata ? (
            <EyeOff className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
          {showMetadata ? "Ocultar Metadados" : "Mostrar Metadados"}
        </button>
      </div>

      {showMetadata && !processing.isAnalyzing && (
        <MetadataViewer
          metadata={originalMetadata}
          sensitiveKeys={sensitiveKeys}
          hasSensitiveData={hasSensitiveData}
          onSanitize={onSanitize}
          isSanitizing={processing.isSanitizing}
        />
      )}

      {processing.isAnalyzing && (
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <LoadingSpinner message="Analisando metadados..." />
        </div>
      )}
    </div>
  );
};

export default AnalyzeTab;
