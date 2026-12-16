import type { PDFObject, PDFRef } from "pdf-lib";

// Chaves removidas de todo dicionário do arquivo:
// - Metadata: fluxo XMP (catálogo, páginas, imagens, fontes);
// - PieceInfo: dados privados do aplicativo que criou o PDF (o Illustrator,
//   por exemplo, guarda ali o documento original, com autor e caminhos);
// - LastModified: data da última edição, que acompanha o PieceInfo.
const METADATA_KEYS = ["Metadata", "PieceInfo", "LastModified"];

const randomFileId = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");

/**
 * Remove os metadados de um PDF e devolve os bytes do arquivo limpo:
 * - o dicionário Info (Title, Author, Subject, Keywords, Creator, Producer,
 *   CreationDate, ModDate e chaves customizadas);
 * - os fluxos XMP e os dados privados de aplicativos (METADATA_KEYS);
 * - o identificador do arquivo (/ID do trailer), trocado por um aleatório
 *   para que a cópia limpa não possa ser ligada ao original.
 *
 * Páginas e conteúdo não são alterados.
 */
export const stripPdfMetadata = async (
  bytes: Uint8Array | ArrayBuffer
): Promise<Uint8Array> => {
  const pdfLib = await import("pdf-lib");
  const { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFStream } =
    pdfLib;

  // Sem updateMetadata: false, o pdf-lib grava o próprio Producer, Creator e
  // as datas no Info ao carregar o arquivo.
  const pdfDoc = await PDFDocument.load(bytes, { updateMetadata: false });
  const { context } = pdfDoc;
  const metadataKeys = METADATA_KEYS.map((key) => PDFName.of(key));

  context.trailerInfo.Info = undefined;
  const fileId = PDFHexString.of(randomFileId());
  context.trailerInfo.ID = context.obj([fileId, fileId]);

  // Percorre o que é alcançável a partir do trailer e tira as chaves de
  // metadados de cada dicionário no caminho.
  const reachable = new Set<PDFRef>();
  const pending: PDFObject[] = [
    context.trailerInfo.Root,
    context.trailerInfo.Encrypt,
  ].filter((obj): obj is PDFObject => obj !== undefined);

  let obj: PDFObject | undefined;
  while ((obj = pending.pop()) !== undefined) {
    if (obj instanceof pdfLib.PDFRef) {
      if (reachable.has(obj)) continue;
      reachable.add(obj);
      const target = context.lookup(obj);
      if (target) pending.push(target);
    } else if (obj instanceof PDFDict) {
      for (const key of metadataKeys) obj.delete(key);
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
