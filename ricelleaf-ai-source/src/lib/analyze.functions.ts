import { createServerFn } from "@tanstack/react-start";

export interface AnalyzeResult {
  diseaseKey: string;
  confidence: number;
  treatment?: string;
  confidenceLevel?: string;
  diseaseName?: string;
}

const DATA_URL_RE = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } {
  const match = DATA_URL_RE.exec(dataUrl);
  if (!match) {
    throw new Error("Chỉ chấp nhận tệp ảnh JPG, PNG hoặc WEBP hợp lệ");
  }
  const mimeType = match[1] === "image/jpg" ? "image/jpeg" : match[1];
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const ext = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
  return { blob: new Blob([bytes], { type: mimeType }), ext };
}

export const analyzeLeaf = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const data = input as { imageDataUrl?: string };
    if (!data?.imageDataUrl || typeof data.imageDataUrl !== "string") {
      throw new Error("imageDataUrl is required");
    }
    if (!DATA_URL_RE.test(data.imageDataUrl)) {
      throw new Error("Chỉ chấp nhận tệp ảnh hợp lệ (JPG, PNG, WEBP)");
    }
    if (data.imageDataUrl.length > 11_534_336) {
      throw new Error("Ảnh vượt quá kích thước cho phép (tối đa 8MB)");
    }
    return { imageDataUrl: data.imageDataUrl };
  })
  .handler(async ({ data }): Promise<AnalyzeResult> => {
    const { blob, ext } = dataUrlToBlob(data.imageDataUrl);
    const formData = new FormData();
    formData.append("image", blob, `leaf.${ext}`);

    const apiUrl = process.env.RICELEAF_API_URL || "http://127.0.0.1:7860";
    const normalizedApiUrl = apiUrl.replace(/\/+$/, "");

    const res = await fetch(`${normalizedApiUrl}/predict`, {
      method: "POST",
      body: formData,
      signal: AbortSignal.timeout(45000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(errText || `Không thể kết nối đến Flask API (HTTP ${res.status})`);
    }

    const result = await res.json();
    return {
      diseaseKey: result.disease_en,
      diseaseName: result.disease_vi,
      confidence: Number(result.confidence) / 100,
      confidenceLevel: result.confidence_level,
      treatment: result.treatment,
    };
  });
