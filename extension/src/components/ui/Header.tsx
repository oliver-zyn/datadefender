import React from "react";
import { Shield } from "lucide-react";

const Header: React.FC = () => {
  return (
    <div className="text-center mb-6">
      <div className="flex justify-center items-center gap-2 mb-2 mt-4">
        <Shield className="w-8 h-8 text-purple-400" />
        <h1 className="text-2xl font-bold text-white">DataDefender</h1>
      </div>
      <p className="text-gray-300 text-sm">
        Proteja sua privacidade removendo metadados ocultos
      </p>
    </div>
  );
};

export default Header;
