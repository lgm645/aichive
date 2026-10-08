import sharp from "sharp";
import { evidencePolicy, validEvidenceBytes, type EvidenceImage } from "./evidence-policy";

// Node server validation only. Fixed options and uploaded in-memory bytes;
// never a filename/URL, client options, SVG, resize or evidence re-encoding.
export async function validDecodedEvidence(image: EvidenceImage): Promise<boolean> {
  if (!validEvidenceBytes(image.bytes, image.mimeType)) return false;
  try {
    const decoder = sharp(Buffer.from(image.bytes), { failOn: "warning", unlimited: false,
      limitInputPixels: evidencePolicy.maxPixels, limitInputChannels: evidencePolicy.maxChannels, sequentialRead: true });
    const metadata = await decoder.metadata(), format = image.mimeType === "image/png" ? "png" : "jpeg";
    const { width, height } = metadata;
    if (metadata.format !== format || !width || !height || width > evidencePolicy.maxDimension || height > evidencePolicy.maxDimension
      || width * height > evidencePolicy.maxPixels || (metadata.pages ?? 1) !== 1) return false;
    // metadata() alone does not read all pixels. Materialize the complete raster
    // with strict warning/truncation failure and bounded 8-bit output, then discard it.
    const decoded = await decoder.timeout({ seconds: evidencePolicy.decodeSeconds }).raw({ depth: "uchar" }).toBuffer({ resolveWithObject: true });
    return decoded.info.width === width && decoded.info.height === height && decoded.info.channels <= evidencePolicy.maxChannels
      && decoded.data.byteLength > 0 && decoded.data.byteLength <= evidencePolicy.maxPixels * evidencePolicy.maxChannels;
  } catch { return false; } // No native decoder details escape the validation boundary.
}
