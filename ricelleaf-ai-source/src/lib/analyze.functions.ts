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
    const spaceUrl = (process.env.RICELEAF_API_URL || "").replace(/\/+$/, "");
    if (!spaceUrl) {
      throw new Error("Thiếu biến môi trường RICELEAF_API_URL");
    }

    const authHeaders: Record<string, string> = {};
    if (process.env.HF_TOKEN) {
      authHeaders.Authorization = `Bearer ${process.env.HF_TOKEN}`;
    }

    const { blob, ext } = dataUrlToBlob(data.imageDataUrl);

    // 1. Upload ảnh lên Gradio Space
    const formData = new FormData();
    formData.append("files", blob, `leaf.${ext}`);
    const uploadRes = await fetch(`${spaceUrl}/gradio_api/upload`, {
      method: "POST",
      headers: authHeaders,
      body: formData,
      signal: AbortSignal.timeout(30000),
    });
    if (!uploadRes.ok) {
      throw new Error(`Upload ảnh thất bại (HTTP ${uploadRes.status})`);
    }
    const uploadedPaths = (await uploadRes.json()) as string[];
    const remotePath = uploadedPaths?.[0];
    if (!remotePath) {
      throw new Error("Không nhận được đường dẫn ảnh từ Gradio Space");
    }

    // 2. Gọi dự đoán
    const callRes = await fetch(`${spaceUrl}/gradio_api/call/predict`, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ data: [{ path: remotePath }] }),
      signal: AbortSignal.timeout(30000),
    });
    if (!callRes.ok) {
      throw new Error(`Gọi API dự đoán thất bại (HTTP ${callRes.status})`);
    }
    const { event_id: eventId } = (await callRes.json()) as { event_id?: string };
    if (!eventId) {
      throw new Error("Không nhận được event_id từ Gradio");
    }

    // 3. Lấy kết quả từ stream SSE
    const resultRes = await fetch(`${spaceUrl}/gradio_api/call/predict/${eventId}`, {
      headers: { ...authHeaders, Accept: "text/event-stream" },
      signal: AbortSignal.timeout(60000),
    });
    if (!resultRes.ok) {
      throw new Error(`Không lấy được kết quả từ Gradio (HTTP ${resultRes.status})`);
    }

    const sseText = await resultRes.text();
    let currentEvent = "";
    let resultData: {
      disease_en?: string;
      disease_vi?: string;
      confidence?: number;
      confidence_level?: string;
      treatment?: string;
      error?: string;
    } | null = null;

    for (const line of sseText.split(/\r?\n/)) {
      if (line.startsWith("event:")) {
        currentEvent = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        const rawJson = line.slice(5).trim();
        if (currentEvent === "error") {
          throw new Error(`Lỗi trên Gradio Space: ${rawJson}`);
        }
        if (currentEvent === "complete" && rawJson) {
          const parsed = JSON.parse(rawJson);
          resultData = Array.isArray(parsed) ? parsed[0] : parsed;
        }
      }
    }

    if (!resultData || resultData.error || !resultData.disease_en) {
      throw new Error(resultData?.error || "Không nhận được kết quả hợp lệ từ model");
    }

    return {
      diseaseKey: resultData.disease_en,
      diseaseName: resultData.disease_vi,
      confidence: Number(resultData.confidence) / 100,
      confidenceLevel: resultData.confidence_level,
      treatment: resultData.treatment,
    };
  });
