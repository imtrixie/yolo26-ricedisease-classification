import { createServerFn } from "@tanstack/react-start";
import { DISEASE_KEYS } from "./diseases";

export interface AnalyzeResult {
  diseaseKey: string;
  confidence: number;
  treatment?: string;
  confidenceLevel?: string;
  diseaseName?: string;
}

export const analyzeLeaf = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const data = input as { imageDataUrl?: string };
    if (!data?.imageDataUrl || typeof data.imageDataUrl !== "string") {
      throw new Error("imageDataUrl is required");
    }
    if (!data.imageDataUrl.startsWith("data:image/")) {
      throw new Error("Chỉ chấp nhận tệp ảnh hợp lệ");
    }
    // Server-side size cap (~8MB raw → ~11MB base64) to prevent abuse
    if (data.imageDataUrl.length > 11_534_336) {
      throw new Error("Ảnh vượt quá kích thước cho phép");
    }
    return { imageDataUrl: data.imageDataUrl };
  })
  .handler(async ({ data }): Promise<AnalyzeResult> => {

  // Chuyển Base64 thành Blob
  const imageResponse = await fetch(data.imageDataUrl);
  const imageBlob = await imageResponse.blob();

  // Tạo FormData
  const formData = new FormData();
  formData.append("image", imageBlob, "leaf.jpg");

  // Gửi sang Flask
  const apiUrl = process.env.RICELEAF_API_URL || "http://127.0.0.1:5000";
  const normalizedApiUrl = apiUrl.endsWith("/") ? apiUrl.slice(0, -1) : apiUrl;
  const res = await fetch(`${normalizedApiUrl}/predict`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error("Không thể kết nối đến Flask API");
  }

  const result = await res.json();

  return {
  diseaseKey: result.disease_en,
  diseaseName: result.disease_vi,
  confidence: result.confidence / 100,
  confidenceLevel: result.confidence_level,
  treatment: result.treatment,
  };
});