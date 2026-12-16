import React from "react";
import {
  AlertTriangle,
  Info,
  Lock,
  MapPin,
  Camera,
  Clock,
  Smartphone,
  Users,
  FileText,
  Shield,
  Upload,
  FileCheck,
  Hash,
} from "lucide-react";
import type { TabType } from "../../types";

type ExtendedTabType = TabType | "sobre";

interface AboutTabProps {
  setActiveTab: (tab: ExtendedTabType) => void;
}

const AboutTab: React.FC<AboutTabProps> = ({ setActiveTab }) => {
  return (
    <div className="space-y-4">
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
        <div className="text-center mb-4">
          <AlertTriangle className="w-10 h-10 text-yellow-400 mx-auto mb-2" />
          <h2 className="text-lg font-bold text-white mb-1">
            O Problema dos Metadados Ocultos
          </h2>
          <p className="text-gray-300 text-xs">
            Seus arquivos podem revelar mais do que você imagina
          </p>
        </div>

        <div className="space-y-3 mb-4">
          <div className="bg-slate-700 rounded-lg p-3">
            <Info className="w-5 h-5 text-blue-400 mb-1.5" />
            <h3 className="text-sm font-semibold text-white mb-1">
              O que são Metadados?
            </h3>
            <p className="text-gray-300 text-xs">
              Dados invisíveis dentro de arquivos digitais com informações
              sobre quando, onde e como o arquivo foi criado.
            </p>
          </div>

          <div className="bg-slate-700 rounded-lg p-3">
            <Lock className="w-5 h-5 text-red-400 mb-1.5" />
            <h3 className="text-sm font-semibold text-white mb-1">
              Informações Sensíveis
            </h3>
            <p className="text-gray-300 text-xs">
              Localização GPS, autor, dispositivo usado e outras informações
              pessoais ficam expostas.
            </p>
          </div>

          <div className="bg-slate-700 rounded-lg p-3">
            <MapPin className="w-5 h-5 text-purple-400 mb-1.5" />
            <h3 className="text-sm font-semibold text-white mb-1">
              Exemplo Real
            </h3>
            <p className="text-gray-300 text-xs">
              Fotos de smartphone podem expor sua localização exata,
              comprometendo sua privacidade.
            </p>
          </div>
        </div>

        <div className="bg-slate-700 rounded-lg p-3 mb-3">
          <h3 className="text-sm font-semibold text-white mb-2">
            Metadados típicos:
          </h3>

          <div className="space-y-2">
            <div>
              <h4 className="text-purple-400 font-medium text-xs mb-1 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5" />
                Imagens (JPEG/PNG)
              </h4>
              <ul className="space-y-0.5 text-gray-300 text-xs">
                <li className="flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 text-red-400" />
                  Coordenadas GPS
                </li>
                <li className="flex items-center gap-1.5">
                  <Camera className="w-3 h-3 text-red-400" />
                  Marca e modelo da câmera
                </li>
                <li className="flex items-center gap-1.5">
                  <Clock className="w-3 h-3 text-red-400" />
                  Data e hora exata
                </li>
                <li className="flex items-center gap-1.5">
                  <Smartphone className="w-3 h-3 text-red-400" />
                  Configurações do dispositivo
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-purple-400 font-medium text-xs mb-1 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                Documentos PDF
              </h4>
              <ul className="space-y-0.5 text-gray-300 text-xs">
                <li className="flex items-center gap-1.5">
                  <Users className="w-3 h-3 text-red-400" />
                  Autor e criador
                </li>
                <li className="flex items-center gap-1.5">
                  <FileText className="w-3 h-3 text-red-400" />
                  Software utilizado
                </li>
                <li className="flex items-center gap-1.5">
                  <Clock className="w-3 h-3 text-red-400" />
                  Datas de criação/modificação
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
        <div className="text-center mb-4">
          <Shield className="w-10 h-10 text-purple-400 mx-auto mb-2" />
          <h2 className="text-lg font-bold text-white mb-1">
            DataDefender: Sua Proteção
          </h2>
          <p className="text-gray-300 text-xs">
            Sanitize seus arquivos de forma segura e privada
          </p>
        </div>

        <div className="space-y-2 mb-4">
          <div className="bg-slate-700 rounded-lg p-3 flex items-start gap-2">
            <Lock className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-white">
                Processamento Local
              </h3>
              <p className="text-gray-300 text-xs">
                100% no seu navegador. Nenhum arquivo sai do dispositivo.
              </p>
            </div>
          </div>

          <div className="bg-slate-700 rounded-lg p-3 flex items-start gap-2">
            <Hash className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-white">
                Hash SHA-256
              </h3>
              <p className="text-gray-300 text-xs">
                Impressão digital única para auditoria.
              </p>
            </div>
          </div>

          <div className="bg-slate-700 rounded-lg p-3 flex items-start gap-2">
            <FileCheck className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-white">
                Certificado
              </h3>
              <p className="text-gray-300 text-xs">
                Comprovante de que apenas metadados sensíveis foram removidos.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => setActiveTab("upload")}
          className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-2.5 rounded-lg font-semibold hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2 text-sm"
        >
          <Upload className="w-4 h-4" />
          Começar Agora
        </button>
      </div>
    </div>
  );
};

export default AboutTab;
