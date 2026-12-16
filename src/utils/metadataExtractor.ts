import type { FileMetadata } from "../types/index";
import ExifReader from "exifreader";

export const extractImageMetadata = async (
  file: File
): Promise<FileMetadata> => {
  const metadata: FileMetadata = {};

  try {
    metadata["Nome do arquivo"] = file.name;
    metadata["Tamanho"] = `${(file.size / 1024).toFixed(2)} KB`;
    metadata["Tipo MIME"] = file.type;
    metadata["Data de modificação"] = new Date(
      file.lastModified
    ).toLocaleString("pt-BR");

    const img = new Image();
    const imageLoaded = new Promise<void>((resolve) => {
      img.onload = () => {
        metadata["Largura"] = `${img.width}px`;
        metadata["Altura"] = `${img.height}px`;
        metadata["Dimensões"] = `${img.width}x${img.height}`;
        resolve();
      };
      img.onerror = () => resolve();
    });

    img.src = URL.createObjectURL(file);
    await imageLoaded;

    const arrayBuffer = await file.arrayBuffer();
    const exifData = ExifReader.load(arrayBuffer);

    const exifMappings = {
      Make: "Fabricante da câmera",
      Model: "Modelo da câmera",
      Software: "Software",
      DateTime: "Data/Hora da foto",
      DateTimeOriginal: "Data original",
      DateTimeDigitized: "Data digitalizada",
      Artist: "Artista/Autor",
      Copyright: "Copyright",
      ImageDescription: "Descrição da imagem",
      Orientation: "Orientação",
      XResolution: "Resolução X",
      YResolution: "Resolução Y",
      WhiteBalance: "Balanço de branco",
      Flash: "Flash",
      FNumber: "Abertura (f)",
      ExposureTime: "Tempo de exposição",
      ISO: "ISO",
      FocalLength: "Distância focal",
      ColorSpace: "Espaço de cor",
      ExifImageWidth: "Largura EXIF",
      ExifImageHeight: "Altura EXIF",
    };

    const gpsInfo = {
      GPSLatitudeRef: "GPS Referência Latitude",
      GPSLatitude: "GPS Latitude",
      GPSLongitudeRef: "GPS Referência Longitude",
      GPSLongitude: "GPS Longitude",
      GPSAltitudeRef: "GPS Referência Altitude",
      GPSAltitude: "GPS Altitude",
      GPSTimeStamp: "GPS Timestamp",
      GPSDateStamp: "GPS Data",
    };

    Object.entries(exifMappings).forEach(([exifKey, displayName]) => {
      if (exifData[exifKey]?.description) {
        metadata[displayName] = exifData[exifKey].description;
      }
    });

    Object.entries(gpsInfo).forEach(([gpsKey, displayName]) => {
      if (exifData[gpsKey]?.description) {
        metadata[displayName] = exifData[gpsKey].description;
      }
    });

    if (exifData.GPSLatitude && exifData.GPSLongitude) {
      const lat = exifData.GPSLatitude.description;
      const lng = exifData.GPSLongitude.description;
      const latRef = exifData.GPSLatitudeRef?.description || "";
      const lngRef = exifData.GPSLongitudeRef?.description || "";

      if (lat && lng) {
        metadata["Coordenadas GPS"] = `${lat}${latRef}, ${lng}${lngRef}`;
      }
    }

    if (exifData.Thumbnail) {
      metadata["Thumbnail"] = "Presente";
    }

    return metadata;
  } catch (error) {
    console.error("Erro ao extrair metadados EXIF:", error);

    return {
      "Nome do arquivo": file.name,
      Tamanho: `${(file.size / 1024).toFixed(2)} KB`,
      "Tipo MIME": file.type,
      "Data de modificação": new Date(file.lastModified).toLocaleString(
        "pt-BR"
      ),
    };
  }
};

// Chaves do Info que já aparecem com nome próprio (Título, Autor etc.).
const STANDARD_PDF_INFO_KEYS = [
  "Title",
  "Author",
  "Subject",
  "Keywords",
  "Creator",
  "Producer",
  "CreationDate",
  "ModDate",
];

const shortenText = (text: string, maxLength: number): string =>
  text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;

export const extractPdfMetadata = async (file: File): Promise<FileMetadata> => {
  const metadata: FileMetadata = {};

  try {
    metadata["Nome do arquivo"] = file.name;
    metadata["Tamanho"] = `${(file.size / 1024).toFixed(2)} KB`;
    metadata["Tipo MIME"] = file.type;
    metadata["Data de modificação"] = new Date(
      file.lastModified
    ).toLocaleString("pt-BR");

    const arrayBuffer = await file.arrayBuffer();
    const {
      PDFDict,
      PDFDocument,
      PDFHexString,
      PDFName,
      PDFStream,
      PDFString,
    } = await import("pdf-lib");

    try {
      // Sem updateMetadata: false, o pdf-lib troca o Producer e a ModDate (e
      // preenche Creator e CreationDate) ao carregar, e eles apareceriam aqui.
      const pdfDoc = await PDFDocument.load(arrayBuffer, {
        updateMetadata: false,
      });
      const pageCount = pdfDoc.getPageCount();
      metadata["Número de páginas"] = pageCount.toString();

      const title = pdfDoc.getTitle();
      const author = pdfDoc.getAuthor();
      const subject = pdfDoc.getSubject();
      const keywords = pdfDoc.getKeywords();
      const creator = pdfDoc.getCreator();
      const producer = pdfDoc.getProducer();
      const creationDate = pdfDoc.getCreationDate();
      const modificationDate = pdfDoc.getModificationDate();

      if (title) metadata["Título"] = title;
      if (author) metadata["Autor"] = author;
      if (subject) metadata["Assunto"] = subject;
      if (keywords) metadata["Palavras-chave"] = keywords;
      if (creator) metadata["Criador"] = creator;
      if (producer) metadata["Produtor"] = producer;
      if (creationDate)
        metadata["Data de criação"] = creationDate.toLocaleString("pt-BR");
      if (modificationDate)
        metadata["Data de modificação PDF"] =
          modificationDate.toLocaleString("pt-BR");

      const { context } = pdfDoc;

      const info = context.lookup(context.trailerInfo.Info);
      if (info instanceof PDFDict) {
        const extraProperties = info
          .entries()
          .filter(([key]) => !STANDARD_PDF_INFO_KEYS.includes(key.decodeText()))
          .map(([key, value]) => {
            const resolved = context.lookup(value);
            const text =
              resolved instanceof PDFString || resolved instanceof PDFHexString
                ? resolved.decodeText()
                : String(resolved);
            return `${key.decodeText()}: ${shortenText(text, 80)}`;
          });
        if (extraProperties.length > 0)
          metadata["Outras propriedades do PDF"] = extraProperties.join("; ");
      }

      const metadataKey = PDFName.of("Metadata");
      const xmpCount = context.enumerateIndirectObjects().filter(([, obj]) => {
        const dict = obj instanceof PDFStream ? obj.dict : obj;
        return dict instanceof PDFDict && dict.has(metadataKey);
      }).length;
      if (xmpCount > 0)
        metadata["Metadados XMP"] =
          xmpCount === 1 ? "Presente" : `Presente em ${xmpCount} objetos`;
    } catch (pdfError) {
      console.error("Erro ao processar PDF:", pdfError);
      metadata["Erro"] =
        "Não foi possível processar o PDF (pode estar criptografado ou corrompido)";
    }

    return metadata;
  } catch (error) {
    console.error("Erro ao extrair metadados do PDF:", error);

    return {
      "Nome do arquivo": file.name,
      Tamanho: `${(file.size / 1024).toFixed(2)} KB`,
      "Tipo MIME": file.type,
      "Data de modificação": new Date(file.lastModified).toLocaleString(
        "pt-BR"
      ),
      Erro: "Erro ao processar arquivo PDF",
    };
  }
};

export const extractGenericMetadata = async (
  file: File
): Promise<FileMetadata> => {
  return Promise.resolve({
    "Nome do arquivo": file.name,
    Tamanho: `${(file.size / 1024).toFixed(2)} KB`,
    "Tipo MIME": file.type,
    "Data de modificação": new Date(file.lastModified).toLocaleString("pt-BR"),
  });
};
