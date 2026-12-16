import { beforeEach, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { sanitizePdfFile as sanitizeApp } from "../src/utils/fileSanitizer";
import { extractPdfMetadata as extractApp } from "../src/utils/metadataExtractor";
import { sanitizePdfFile as sanitizeExtension } from "../extension/src/lib/fileSanitizer";
import { extractPdfMetadata as extractExtension } from "../extension/src/lib/metadataExtractor";
import { SECRETS, buildPdfWithMetadata } from "./helpers/pdfWithMetadata";

// Permite simular uma limpeza que só tira o Info e deixa o XMP, para conferir
// que a releitura pega o que sobrou.
const strip = vi.hoisted(() => ({ keepXmp: false }));

const keepXmpStrip = async (bytes: Uint8Array | ArrayBuffer) => {
  const pdfDoc = await PDFDocument.load(bytes, { updateMetadata: false });
  pdfDoc.context.trailerInfo.Info = undefined;
  return pdfDoc.save();
};

vi.mock("../src/utils/pdfMetadata", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../src/utils/pdfMetadata")>();
  return {
    stripPdfMetadata: (bytes: Uint8Array | ArrayBuffer) =>
      strip.keepXmp ? keepXmpStrip(bytes) : actual.stripPdfMetadata(bytes),
  };
});

vi.mock("../extension/src/lib/pdfMetadata", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../extension/src/lib/pdfMetadata")>();
  return {
    stripPdfMetadata: (bytes: Uint8Array | ArrayBuffer) =>
      strip.keepXmp ? keepXmpStrip(bytes) : actual.stripPdfMetadata(bytes),
  };
});

const INFO_KEYS = [
  "Título",
  "Autor",
  "Assunto",
  "Palavras-chave",
  "Criador",
  "Produtor",
  "Data de criação",
  "Data de modificação PDF",
  "Outras propriedades do PDF",
];

const pdfFile = async () =>
  new File([await buildPdfWithMetadata()], "relatorio.pdf", {
    type: "application/pdf",
  });

describe.each([
  ["app", sanitizeApp, extractApp],
  ["extensão", sanitizeExtension, extractExtension],
])("sanitizePdfFile (%s)", (_name, sanitizePdfFile, extractPdfMetadata) => {
  beforeEach(() => {
    strip.keepXmp = false;
  });

  it("o extrator mostra os metadados do original, sem os do pdf-lib", async () => {
    const metadata = await extractPdfMetadata(await pdfFile());

    expect(metadata).toMatchObject({
      Título: SECRETS.title,
      Autor: SECRETS.author,
      Assunto: SECRETS.subject,
      "Palavras-chave": SECRETS.keywords,
      Criador: SECRETS.creator,
      Produtor: SECRETS.producer,
      "Metadados XMP": "Presente em 2 objetos",
    });
    expect(metadata["Outras propriedades do PDF"]).toBe(
      `Company: ${SECRETS.company}; Manager: ${SECRETS.manager}`
    );
  });

  it("marca como verificado quando nada sobra", async () => {
    const file = await pdfFile();
    const originalMetadata = await extractPdfMetadata(file);

    const result = await sanitizePdfFile(file, originalMetadata);

    expect(result.certificate.status).toBe("VERIFIED");
    expect(result.certificate.remainingMetadata).toEqual([]);
    expect(result.certificate.removedMetadata.sort()).toEqual(
      [...INFO_KEYS, "Metadados XMP"].sort()
    );
    expect(result.removedMetadataCount).toBe(INFO_KEYS.length + 1);
    expect(result.sanitizedHash).not.toBe(result.originalHash);
    expect(result.sanitizedSize).toBe(result.file.size);

    const sanitizedMetadata = await extractPdfMetadata(result.file);
    expect(sanitizedMetadata["Número de páginas"]).toBe("1");
  });

  it("lista o que sobrou e não marca como verificado", async () => {
    strip.keepXmp = true;
    const file = await pdfFile();
    const originalMetadata = await extractPdfMetadata(file);

    const result = await sanitizePdfFile(file, originalMetadata);

    expect(result.certificate.status).toBe("INCOMPLETE");
    expect(result.certificate.remainingMetadata).toEqual(["Metadados XMP"]);
    expect(result.certificate.removedMetadata.sort()).toEqual(
      [...INFO_KEYS].sort()
    );
    expect(result.removedMetadataCount).toBe(INFO_KEYS.length);
  });
});
