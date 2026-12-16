import React from "react";
import { AlertTriangle, Shield } from "lucide-react";
import type { FileMetadata } from "../../types";

interface MetadataViewerProps {
  metadata: FileMetadata;
  sensitiveKeys: string[];
  hasSensitiveData: boolean;
  onSanitize: () => void;
  isSanitizing: boolean;
}

const MetadataViewer: React.FC<MetadataViewerProps> = ({
  metadata,
  sensitiveKeys,
  hasSensitiveData,
  onSanitize,
  isSanitizing,
}) => {
  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      <h3 className="text-sm font-semibold text-white mb-3">
        Metadados Encontrados
      </h3>
      <div className="grid gap-2 max-h-64 overflow-y-auto">
        {Object.entries(metadata).map(([key, value]) => {
          const isSensitive = sensitiveKeys.includes(key);
          return (
            <div
              key={key}
              className={`flex justify-between items-center p-2 rounded-lg text-xs ${
                isSensitive
                  ? "bg-red-900/30 border border-red-500/30"
                  : "bg-slate-700"
              }`}
            >
              <span className="text-gray-300 font-medium">{key}:</span>
              <div className="flex items-center gap-2">
                <span className="text-white truncate max-w-[180px]">
                  {value}
                </span>
                {isSensitive && (
                  <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {hasSensitiveData && (
        <div className="mt-4 p-3 bg-red-900/20 border border-red-500/30 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="w-4 h-4 text-red-400" />
            <span className="text-red-400 font-semibold text-xs">
              Metadados Sensíveis Detectados
            </span>
          </div>
          <p className="text-gray-300 text-xs">
            Recomendamos a sanitização antes de compartilhar este arquivo.
          </p>
        </div>
      )}

      <button
        onClick={onSanitize}
        disabled={isSanitizing}
        className="w-full mt-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm"
      >
        <Shield className="w-4 h-4" />
        {isSanitizing ? "Sanitizando..." : "Sanitizar Arquivo"}
      </button>
    </div>
  );
};

export default MetadataViewer;
