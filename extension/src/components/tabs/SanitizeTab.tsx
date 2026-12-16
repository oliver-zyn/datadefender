import React from "react";
import {
  AlertTriangle,
  Check,
  Download,
  FileCheck,
  Hash,
  Award,
} from "lucide-react";
import type { ProcessingState, SanitizedFileResult } from "../../types";
import { downloadCertificate, isPdfFile } from "../../lib/fileHelpers";
import LoadingSpinner from "../ui/LoadingSpinner";

interface SanitizeTabProps {
  processing: ProcessingState;
  sanitizedResult: SanitizedFileResult | null;
  onDownload: () => void;
  onReset: () => void;
}

const SanitizeTab: React.FC<SanitizeTabProps> = ({
  processing,
  sanitizedResult,
  onDownload,
  onReset,
}) => {
  const isVerified = sanitizedResult?.certificate.status === "VERIFIED";

  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      {processing.isSanitizing ? (
        <div className="text-center py-4">
          <LoadingSpinner size="md" />
          <h3 className="text-base font-semibold text-white mb-1 mt-2">
            Sanitizando arquivo...
          </h3>
          <p className="text-gray-400 text-xs">
            Removendo metadados sensíveis com segurança
          </p>
        </div>
      ) : sanitizedResult ? (
        <div className="text-center">
          {isVerified ? (
            <>
              <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Check className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-base font-semibold text-white mb-1">
                Arquivo Sanitizado!
              </h3>
              <p className="text-gray-400 text-xs mb-4">
                {sanitizedResult.removedMetadataCount} metadados sensíveis
                removidos
              </p>
            </>
          ) : (
            <>
              <div className="w-12 h-12 bg-yellow-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-base font-semibold text-white mb-1">
                Limpeza Incompleta
              </h3>
              <p className="text-gray-400 text-xs mb-4">
                Ainda há metadados sensíveis no arquivo limpo
              </p>
            </>
          )}

          {!isVerified && (
            <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-3 mb-3 text-left">
              <h4 className="text-yellow-400 font-medium mb-1 text-xs flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Continuam no arquivo
              </h4>
              <ul className="list-disc list-inside text-xs text-gray-300">
                {sanitizedResult.certificate.remainingMetadata.map((key) => (
                  <li key={key}>{key}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="bg-slate-700 rounded-lg p-3 mb-3 text-left">
            <h4 className="text-white font-medium mb-2 text-xs">
              📁 Arquivo Processado
            </h4>
            <div className="text-xs space-y-0.5">
              <p className="text-gray-300 truncate">
                Nome: {sanitizedResult.file.name}
              </p>
              <p className="text-gray-400">
                Tamanho: {(sanitizedResult.sanitizedSize / 1024).toFixed(2)} KB
              </p>
              <p className="text-gray-400">
                Metadados removidos: {sanitizedResult.removedMetadataCount}
              </p>
              {sanitizedResult.certificate.removedMetadata.length > 0 && (
                <p className="text-gray-400">
                  Removidos:{" "}
                  {sanitizedResult.certificate.removedMetadata.join(", ")}
                </p>
              )}
              {isPdfFile(sanitizedResult.file) && (
                <p className="text-gray-500 pt-1">
                  Comentários, anexos e fotos dentro do PDF não são alterados.
                </p>
              )}
            </div>
          </div>

          <div className="bg-slate-700 rounded-lg p-3 mb-3 text-left">
            <h4 className="text-white font-medium mb-2 text-xs flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5" />
              SHA-256
            </h4>
            <div className="space-y-1.5 text-[10px] font-mono">
              <div>
                <p className="text-gray-300 mb-0.5">Original:</p>
                <p className="text-blue-400 bg-slate-800 p-1.5 rounded break-all">
                  {sanitizedResult.originalHash}
                </p>
              </div>
              <div>
                <p className="text-gray-300 mb-0.5">Sanitizado:</p>
                <p className="text-green-400 bg-slate-800 p-1.5 rounded break-all">
                  {sanitizedResult.sanitizedHash}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-700 rounded-lg p-3 mb-4 text-left">
            <h4 className="text-white font-medium mb-2 text-xs flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" />
              Certificado
            </h4>
            <div className="text-xs space-y-0.5">
              <p className="text-gray-300 truncate">
                ID: {sanitizedResult.certificate.id}
              </p>
              <p className="text-gray-400">
                Data:{" "}
                {new Date(
                  sanitizedResult.certificate.timestamp
                ).toLocaleString("pt-BR")}
              </p>
              <p className={isVerified ? "text-green-400" : "text-yellow-400"}>
                Status: {sanitizedResult.certificate.status}{" "}
                {isVerified ? "✓" : "⚠"}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              onClick={onDownload}
              className="bg-purple-600 hover:bg-purple-700 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm"
            >
              <Download className="w-4 h-4" />
              {isVerified ? "Baixar Arquivo Limpo" : "Baixar Arquivo"}
            </button>

            <button
              onClick={() => downloadCertificate(sanitizedResult.certificate)}
              className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm"
            >
              <FileCheck className="w-4 h-4" />
              Baixar Certificado
            </button>

            <button
              onClick={onReset}
              className="bg-slate-600 hover:bg-slate-700 text-white py-2 px-4 rounded-lg transition-colors text-sm"
            >
              Processar Outro Arquivo
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default SanitizeTab;
