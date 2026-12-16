import type { FileMetadata, SanitizedFileResult } from "../types/index";
import {
  generateFileHash,
  generateSanitizationCertificate,
  getSensitiveMetadataKeys,
} from "../utils/fileHelpers";
import { extractPdfMetadata } from "../utils/metadataExtractor";
import { stripPdfMetadata } from "../utils/pdfMetadata";

export const sanitizeImageFile = async (
  file: File,
  originalMetadata: FileMetadata
): Promise<SanitizedFileResult> => {
  const originalHash = await generateFileHash(file);

  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      reject(new Error("Não foi possível obter contexto do canvas"));
      return;
    }

    img.onload = async () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      canvas.toBlob(
        async (blob) => {
          if (!blob) {
            reject(new Error("Erro ao criar blob"));
            return;
          }

          const sanitizedFile = new File([blob], `sanitized_${file.name}`, {
            type: file.type,
            lastModified: Date.now(),
          });

          const sanitizedHash = await generateFileHash(sanitizedFile);

          const sensitiveKeys = getSensitiveMetadataKeys();
          const removedMetadata = Object.keys(originalMetadata).filter((key) =>
            sensitiveKeys.includes(key)
          );

          const certificate = generateSanitizationCertificate(
            file.name,
            originalHash,
            sanitizedHash,
            removedMetadata,
            // O canvas gera um arquivo novo, só com os pixels; a imagem limpa
            // não é relida.
            []
          );

          resolve({
            file: sanitizedFile,
            originalSize: file.size,
            sanitizedSize: sanitizedFile.size,
            removedMetadataCount: removedMetadata.length,
            originalHash,
            sanitizedHash,
            certificate,
          });
        },
        file.type,
        0.95
      );
    };

    img.onerror = () => {
      reject(new Error("Erro ao carregar imagem"));
    };

    img.src = URL.createObjectURL(file);
  });
};

export const sanitizePdfFile = async (
  file: File,
  originalMetadata: FileMetadata
): Promise<SanitizedFileResult> => {
  const originalHash = await generateFileHash(file);

  const cleanBytes = await stripPdfMetadata(await file.arrayBuffer());
  const sanitizedFile = new File([cleanBytes], `sanitized_${file.name}`, {
    type: file.type,
    lastModified: Date.now(),
  });

  const sanitizedHash = await generateFileHash(sanitizedFile);

  // Relê o arquivo gerado: o certificado só conta como removido o que saiu
  // de fato, e o que sobrar fica em remainingMetadata.
  const sanitizedMetadata = await extractPdfMetadata(sanitizedFile);
  if (sanitizedMetadata["Erro"]) {
    throw new Error("Não foi possível reler o PDF limpo");
  }

  const sensitiveKeys = getSensitiveMetadataKeys();
  const remainingMetadata = Object.keys(sanitizedMetadata).filter((key) =>
    sensitiveKeys.includes(key)
  );
  const removedMetadata = Object.keys(originalMetadata).filter(
    (key) => sensitiveKeys.includes(key) && !remainingMetadata.includes(key)
  );

  const certificate = generateSanitizationCertificate(
    file.name,
    originalHash,
    sanitizedHash,
    removedMetadata,
    remainingMetadata
  );

  return {
    file: sanitizedFile,
    originalSize: file.size,
    sanitizedSize: sanitizedFile.size,
    removedMetadataCount: removedMetadata.length,
    originalHash,
    sanitizedHash,
    certificate,
  };
};
