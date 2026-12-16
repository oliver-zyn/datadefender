import { Buffer } from "node:buffer";
import { inflateSync } from "node:zlib";
import {
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFString,
  StandardFonts,
} from "pdf-lib";

// Valores únicos, para procurar nos bytes do arquivo limpo.
export const SECRETS = {
  title: "Titulo-Secreto-7Q2",
  author: "Autora-Secreta-K9P",
  subject: "Assunto-Secreto-M4X",
  keywords: "Palavra-Secreta-B8R",
  creator: "Criador-Secreto-T3W",
  producer: "Produtor-Secreto-Z5N",
  creationDate: "D:20200102030405Z",
  modDate: "D:20210607080910Z",
  company: "Empresa-Secreta-H6J",
  manager: "Gerente-Secreto-V2C",
  oldAuthor: "Autor-Antigo-F1D",
  documentXmp: "Autora-XMP-L7S",
  pageXmp: "Pagina-XMP-R3G",
  pieceInfo: "Caminho-Privado-W8E",
  lastModified: "D:20190304050607Z",
  fileId: "0f1e2d3c4b5a69788796a5b4c3d2e1f0",
};

export const PAGE_SIZE = { width: 300, height: 200 };

const xmpPacket = (creator: string): string =>
  `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">
      <dc:creator><rdf:Seq><rdf:li>${creator}</rdf:li></rdf:Seq></dc:creator>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;

/**
 * Gera um PDF de uma página com texto e com metadados em todos os lugares que
 * a limpeza precisa cobrir: Info com as chaves padrão (em string literal e
 * hexadecimal), chaves customizadas (uma com valor indireto), um Info antigo
 * sem referência (como sobra de atualização incremental), XMP no catálogo e
 * na página, PieceInfo e LastModified e um /ID fixo no trailer.
 */
export const buildPdfWithMetadata = async (): Promise<Uint8Array> => {
  const pdfDoc = await PDFDocument.create({ updateMetadata: false });
  const { context } = pdfDoc;

  const page = pdfDoc.addPage([PAGE_SIZE.width, PAGE_SIZE.height]);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  page.drawText("Conteudo da pagina", { x: 20, y: 100, size: 14, font });

  const managerRef = context.register(PDFString.of(SECRETS.manager));
  context.trailerInfo.Info = context.register(
    context.obj({
      Title: PDFString.of(SECRETS.title),
      Author: PDFHexString.fromText(SECRETS.author),
      Subject: PDFString.of(SECRETS.subject),
      Keywords: PDFString.of(SECRETS.keywords),
      Creator: PDFString.of(SECRETS.creator),
      Producer: PDFString.of(SECRETS.producer),
      CreationDate: PDFString.of(SECRETS.creationDate),
      ModDate: PDFString.of(SECRETS.modDate),
      Company: PDFString.of(SECRETS.company),
      Manager: managerRef,
      Trapped: PDFName.of("False"),
    })
  );
  context.register(context.obj({ Author: PDFString.of(SECRETS.oldAuthor) }));

  const documentXmp = context.stream(xmpPacket(SECRETS.documentXmp), {
    Type: "Metadata",
    Subtype: "XML",
  });
  pdfDoc.catalog.set(PDFName.of("Metadata"), context.register(documentXmp));

  const pageXmp = context.stream(xmpPacket(SECRETS.pageXmp), {
    Type: "Metadata",
    Subtype: "XML",
  });
  page.node.set(PDFName.of("Metadata"), context.register(pageXmp));

  page.node.set(
    PDFName.of("PieceInfo"),
    context.obj({
      AppPrivada: { Private: PDFString.of(SECRETS.pieceInfo) },
    })
  );
  pdfDoc.catalog.set(
    PDFName.of("LastModified"),
    PDFString.of(SECRETS.lastModified)
  );

  const fileId = PDFHexString.of(SECRETS.fileId);
  context.trailerInfo.ID = context.obj([fileId, fileId]);

  // Sem object streams, os valores ficam legíveis nos bytes do original.
  return pdfDoc.save({ useObjectStreams: false });
};

const latin1 = (bytes: Uint8Array): string =>
  Buffer.from(bytes).toString("latin1");

const utf16Hex = (text: string): string =>
  Array.from(text, (char) =>
    char.charCodeAt(0).toString(16).padStart(4, "0")
  ).join("");

/**
 * Texto pesquisável do arquivo: os bytes crus mais o conteúdo descomprimido
 * de cada fluxo Flate. Sem isso, um valor dentro de um object stream
 * (o padrão do pdf-lib ao salvar) passaria despercebido.
 */
const searchableText = (bytes: Uint8Array): string => {
  const raw = latin1(bytes);
  const parts = [raw];
  const streamStart = /(?<!end)stream\r?\n/g;

  let match: RegExpExecArray | null;
  while ((match = streamStart.exec(raw)) !== null) {
    const start = match.index + match[0].length;
    const end = raw.indexOf("endstream", start);
    if (end === -1) break;
    try {
      parts.push(latin1(inflateSync(bytes.subarray(start, end))));
    } catch {
      // Fluxo sem compressão Flate: já está nos bytes crus.
    }
  }

  return parts.join("\n");
};

/** Valores de SECRETS encontrados no arquivo, em texto ou em hex UTF-16. */
export const findSecretsInBytes = (bytes: Uint8Array): string[] => {
  const text = searchableText(bytes);
  const lowerText = text.toLowerCase();

  return Object.values(SECRETS).filter(
    (value) =>
      text.includes(value) || lowerText.includes(utf16Hex(value).toLowerCase())
  );
};
