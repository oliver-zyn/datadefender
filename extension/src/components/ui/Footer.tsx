import React from "react";

const Footer: React.FC = () => {
  return (
    <div className="mt-8 bg-slate-800/50 rounded-xl p-4 border border-slate-700">
      <h3 className="text-sm font-semibold text-white mb-2">
        🔒 Processamento 100% Local
      </h3>
      <p className="text-gray-400 text-xs">
        Seus arquivos são processados inteiramente no seu navegador. Nenhum
        dado é enviado para servidores externos.
      </p>
    </div>
  );
};

export default Footer;
