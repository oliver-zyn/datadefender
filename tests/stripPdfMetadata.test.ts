import { Buffer } from "node:buffer";
import { describe, expect, it } from "vitest";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFRawStream,
  PDFStream,
} from "pdf-lib";
import { stripPdfMetadata as stripApp } from "../src/utils/pdfMetadata";
import { stripPdfMetadata as stripExtension } from "../extension/src/lib/pdfMetadata";
import {
  PAGE_SIZE,
  SECRETS,
  buildPdfWithMetadata,
  findSecretsInBytes,
} from "./helpers/pdfWithMetadata";

// Bytes de cada fluxo de conteúdo da primeira página.
const pageContents = (pdfDoc: PDFDocument): Uint8Array[] => {
  const contents = pdfDoc.getPage(0).node.Contents();
  const streams =
    contents instanceof PDFArray
      ? contents.asArray().map((ref) => pdfDoc.context.lookup(ref))
      : [contents];

  return streams.map((stream) => {
    if (!(stream instanceof PDFRawStream)) {
      throw new Error("Conteúdo da página não é um fluxo");
    }
    return stream.getContents();
  });
};

const objectsWithXmp = (pdfDoc: PDFDocument) =>
  pdfDoc.context.enumerateIndirectObjects().filter(([, obj]) => {
    const dict = obj instanceof PDFStream ? obj.dict : obj;
    return dict instanceof PDFDict && dict.has(PDFName.of("Metadata"));
  });

describe.each([
  ["app", stripApp],
  ["extensão", stripExtension],
])("stripPdfMetadata (%s)", (_name, stripPdfMetadata) => {
  it("o PDF de teste tem todos os metadados antes da limpeza", async () => {
    const original = await buildPdfWithMetadata();
    const pdfDoc = await PDFDocument.load(original, { updateMetadata: false });

    expect(findSecretsInBytes(original)).toEqual(Object.values(SECRETS));
    expect(pdfDoc.getAuthor()).toBe(SECRETS.author);
    expect(objectsWithXmp(pdfDoc)).toHaveLength(2);
  });

  it("remove o Info e o XMP na leitura pelo pdf-lib", async () => {
    const clean = await stripPdfMetadata(await buildPdfWithMetadata());
    const pdfDoc = await PDFDocument.load(clean, { updateMetadata: false });

    expect(pdfDoc.context.trailerInfo.Info).toBeUndefined();
    expect(pdfDoc.catalog.has(PDFName.of("Metadata"))).toBe(false);
    expect(objectsWithXmp(pdfDoc)).toEqual([]);

    expect(pdfDoc.getTitle()).toBeUndefined();
    expect(pdfDoc.getAuthor()).toBeUndefined();
    expect(pdfDoc.getSubject()).toBeUndefined();
    expect(pdfDoc.getKeywords()).toBeUndefined();
    expect(pdfDoc.getCreator()).toBeUndefined();
    expect(pdfDoc.getProducer()).toBeUndefined();
    expect(pdfDoc.getCreationDate()).toBeUndefined();
    expect(pdfDoc.getModificationDate()).toBeUndefined();
  });

  it("não deixa nenhum valor original nos bytes do arquivo", async () => {
    const clean = await stripPdfMetadata(await buildPdfWithMetadata());

    expect(findSecretsInBytes(clean)).toEqual([]);
    expect(Buffer.from(clean).toString("latin1")).not.toContain("pdf-lib");
  });

  it("troca o identificador do arquivo por um novo", async () => {
    const clean = await stripPdfMetadata(await buildPdfWithMetadata());
    const pdfDoc = await PDFDocument.load(clean, { updateMetadata: false });

    const id = pdfDoc.context.trailerInfo.ID;
    expect(id).toBeInstanceOf(PDFArray);
    const [first] = (id as PDFArray).asArray();
    expect(first).toBeInstanceOf(PDFHexString);
    expect((first as PDFHexString).asString()).toMatch(/^[0-9a-f]{32}$/);
    expect((first as PDFHexString).asString()).not.toBe(SECRETS.fileId);
  });

  it("mantém as páginas e o conteúdo", async () => {
    const original = await buildPdfWithMetadata();
    const clean = await stripPdfMetadata(original);

    const originalDoc = await PDFDocument.load(original);
    const cleanDoc = await PDFDocument.load(clean, {
      throwOnInvalidObject: true,
    });

    expect(cleanDoc.getPageCount()).toBe(1);
    expect(cleanDoc.getPage(0).getSize()).toEqual(PAGE_SIZE);
    expect(pageContents(cleanDoc).length).toBeGreaterThan(0);
    expect(pageContents(cleanDoc)).toEqual(pageContents(originalDoc));

    const fonts = cleanDoc.getPage(0).node.Resources()?.lookup(PDFName.of("Font"));
    expect(fonts).toBeInstanceOf(PDFDict);
    expect((fonts as PDFDict).keys()).toHaveLength(1);
  });
});
