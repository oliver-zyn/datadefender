import type { PDFObject, PDFRef } from "pdf-lib";

/**
 * Remove os metadados de um PDF e devolve os bytes do arquivo limpo:
 * - o dicionário Info (Title, Author, Subject, Keywords, Creator, Producer,
 *   CreationDate, ModDate e chaves customizadas);
 * - os fluxos XMP (`/Metadata`) do catálogo e de qualquer outro objeto
 *   (páginas, imagens, fontes).
 *
 * Páginas e conteúdo não são alterados.
 */
export const stripPdfMetadata = async (
  bytes: Uint8Array | ArrayBuffer
): Promise<Uint8Array> => {
  const pdfLib = await import("pdf-lib");
  const { PDFArray, PDFDict, PDFDocument, PDFName, PDFStream } = pdfLib;

  // Sem updateMetadata: false, o pdf-lib grava o próprio Producer, Creator e
  // as datas no Info ao carregar o arquivo.
  const pdfDoc = await PDFDocument.load(bytes, { updateMetadata: false });
  const { context } = pdfDoc;
  const metadataKey = PDFName.of("Metadata");

  context.trailerInfo.Info = undefined;

  // Percorre o que é alcançável a partir do trailer e tira o /Metadata de
  // cada dicionário no caminho.
  const reachable = new Set<PDFRef>();
  const pending: PDFObject[] = [
    context.trailerInfo.Root,
    context.trailerInfo.Encrypt,
    context.trailerInfo.ID,
  ].filter((obj): obj is PDFObject => obj !== undefined);

  let obj: PDFObject | undefined;
  while ((obj = pending.pop()) !== undefined) {
    if (obj instanceof pdfLib.PDFRef) {
      if (reachable.has(obj)) continue;
      reachable.add(obj);
      const target = context.lookup(obj);
      if (target) pending.push(target);
    } else if (obj instanceof PDFDict) {
      obj.delete(metadataKey);
      for (const [, value] of obj.entries()) pending.push(value);
    } else if (obj instanceof PDFStream) {
      pending.push(obj.dict);
    } else if (obj instanceof PDFArray) {
      for (const item of obj.asArray()) pending.push(item);
    }
  }

  // O pdf-lib grava todos os objetos do contexto, mesmo os que ficaram sem
  // referência. Sem apagar os órfãos, o Info, os fluxos XMP e versões antigas
  // deixadas por atualizações incrementais continuariam no arquivo.
  for (const [ref] of context.enumerateIndirectObjects()) {
    if (!reachable.has(ref)) context.delete(ref);
  }

  return pdfDoc.save({ addDefaultPage: false, updateFieldAppearances: false });
};
