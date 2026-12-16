import { beforeEach, describe, expect, it, vi } from "vitest";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import { sanitizePdfFile as sanitizeApp } from "../src/utils/fileSanitizer";
import { extractPdfMetadata as extractApp } from "../src/utils/metadataExtractor";
import { sanitizePdfFile as sanitizeExtension } from "../extension/src/lib/fileSanitizer";
import { extractPdfMetadata as extractExtension } from "../extension/src/lib/metadataExtractor";
import { SECRETS, buildPdfWithMetadata } from "./helpers/pdfWithMetadata";

type Strip = (bytes: Uint8Array | ArrayBuffer) => Promise<Uint8Array>;

// Permite simular uma limpeza que deixa um XMP no arquivo, para conferir que
// a releitura pega o que sobrou.
const strip = vi.hoisted(() => ({ keepXmp: false }));

const withLeftoverXmp = (stripPdfMetadata: Strip): Strip => async (bytes) => {
  const clean = await stripPdfMetadata(bytes);
  if (!strip.keepXmp) return clean;

  const pdfDoc = await PDFDocument.load(clean, { updateMetadata: false });
  const xmp = pdfDoc.context.stream("<x:xmpmeta/>", {
    Type: "Metadata",
    Subtype: "XML",
  });
  pdfDoc.catalog.set(PDFName.of("Metadata"), pdfDoc.context.register(xmp));
  return pdfDoc.save();
};

vi.mock("../src/utils/pdfMetadata", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../src/utils/pdfMetadata")>();
  return {
    stripPdfMetadata: (bytes: Uint8Array | ArrayBuffer) =>
      withLeftoverXmp(actual.stripPdfMetadata)(bytes),
  };
});

vi.mock("../extension/src/lib/pdfMetadata", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../extension/src/lib/pdfMetadata")>();
  return {
    stripPdfMetadata: (bytes: Uint8Array | ArrayBuffer) =>
      withLeftoverXmp(actual.stripPdfMetadata)(bytes),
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

  it("o extrator não falha com campos do Info fora do padrão", async () => {
    const pdfDoc = await PDFDocument.create({ updateMetadata: false });
    pdfDoc.addPage();
    pdfDoc.context.trailerInfo.Info = pdfDoc.context.register(
      pdfDoc.context.obj({
        Title: PDFString.of(SECRETS.title),
        Producer: PDFName.of("Gerador"),
        ModDate: PDFString.of("20200102"),
      })
    );
    const file = new File([await pdfDoc.save()], "estranho.pdf", {
      type: "application/pdf",
    });

    const metadata = await extractPdfMetadata(file);

    expect(metadata["Erro"]).toBeUndefined();
    expect(metadata).toMatchObject({
      Título: SECRETS.title,
      Produtor: "/Gerador",
      "Data de modificação PDF": "20200102",
    });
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
