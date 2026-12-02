import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { analyzeLeaf, type AnalyzeResult } from "@/lib/analyze.functions";
import { DISEASES, type Severity } from "@/lib/diseases";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Upload, Leaf, Loader2, AlertTriangle, CheckCircle2, History, Trash2, X, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RiceLeaf AI — Nhận diện bệnh trên lá lúa" },
      { name: "description", content: "Tải ảnh lá lúa, nhận chẩn đoán bệnh từ AI và khuyến nghị xử lý ngay." },
    ],
  }),
  component: Index,
});

const MAX_BYTES = 8 * 1024 * 1024;
const ACCEPT = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const CONFIDENCE_THRESHOLD = 0.6;

interface HistoryItem {
  id: string;
  ts: number;
  image: string;
  result: AnalyzeResult;
}

const HISTORY_KEY = "riceleaf:history";

function severityBadge(sev: Severity) {
  const map: Record<Severity, { label: string; cls: string }> = {
    low: { label: "Thấp", cls: "bg-success/15 text-success border-success/30" },
    medium: { label: "Trung bình", cls: "bg-warning/15 text-warning-foreground border-warning/40" },
    high: { label: "Cao", cls: "bg-destructive/15 text-destructive border-destructive/30" },
  };
  return map[sev];
}

function Index() {
  const analyze = useServerFn(analyzeLeaf);
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) setHistory(JSON.parse(raw));
    } catch {}
  }, []);

  function saveHistory(items: HistoryItem[]) {
    setHistory(items);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 20)));
    } catch {}
  }

  async function handleFile(file: File) {
    setError(null);
    setResult(null);
    if (!ACCEPT.includes(file.type)) {
      setError("Chỉ chấp nhận tệp .jpg, .jpeg, .png, .webp");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Ảnh vượt quá 8MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      setPreview(dataUrl);
      setLoading(true);
      try {
        const res = await analyze({ data: { imageDataUrl: dataUrl } });
        setResult(res);
        const item: HistoryItem = {
          id: crypto.randomUUID(),
          ts: Date.now(),
          image: dataUrl,
          result: res,
        };
        saveHistory([item, ...history].slice(0, 20));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Có lỗi xảy ra");
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  }

  function reset() {
    setPreview(null);
    setResult(null);
    setError(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  const disease = result ? DISEASES[result.diseaseKey] : null;
  const stats = history.reduce<Record<string, number>>((acc, h) => {
    acc[h.result.diseaseKey] = (acc[h.result.diseaseKey] || 0) + 1;
    return acc;
  }, {});
  const statEntries = Object.entries(stats).sort((a, b) => b[1] - a[1]);
  const maxCount = Math.max(1, ...Object.values(stats));

  return (
    <div className="min-h-screen">
      <header className="border-b border-border/60 bg-card/60 backdrop-blur-sm sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-primary text-primary-foreground grid place-items-center shadow-sm">
              <Leaf className="size-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">RiceLeaf AI</h1>
              <p className="text-xs text-muted-foreground">Nhận diện bệnh trên lá lúa</p>
            </div>
          </div>
          <Badge variant="outline" className="hidden sm:inline-flex">Rice Disease Detection</Badge>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 space-y-8">
        <section className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Chẩn đoán bệnh lúa bằng <span className="text-primary">trí tuệ nhân tạo</span>
          </h2>
          <p className="text-muted-foreground">
            Tải ảnh lá lúa, hệ thống sẽ phân tích và đưa ra khuyến nghị xử lý trong vài giây.
          </p>
        </section>

        <div className="grid lg:grid-cols-5 gap-6">
          {/* Upload + Preview */}
          <Card className="lg:col-span-3 p-6">
            {!preview ? (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleFile(f);
                }}
                className={cn(
                  "flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed py-16 px-6 cursor-pointer transition-colors",
                  dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-accent/30",
                )}
              >
                <div className="size-14 rounded-full bg-primary/10 grid place-items-center">
                  <Upload className="size-6 text-primary" />
                </div>
                <div className="text-center space-y-1">
                  <p className="font-medium">Kéo thả ảnh vào đây hoặc bấm để chọn</p>
                  <p className="text-sm text-muted-foreground">JPG, PNG, WEBP — tối đa 8MB</p>
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept={ACCEPT.join(",")}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                  }}
                />
              </label>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-xl overflow-hidden bg-muted aspect-video">
                  <img src={preview} alt="Lá lúa đã tải" className="w-full h-full object-contain" />
                  <button
                    onClick={reset}
                    className="absolute top-2 right-2 size-8 rounded-full bg-background/80 backdrop-blur grid place-items-center hover:bg-background"
                    aria-label="Xóa ảnh"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                {loading && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground justify-center py-2">
                    <Loader2 className="size-4 animate-spin" />
                    Đang phân tích ảnh...
                  </div>
                )}
                {!loading && (
                  <Button onClick={() => fileRef.current?.click()} variant="outline" className="w-full">
                    <Upload className="size-4" />
                    Chọn ảnh khác
                  </Button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept={ACCEPT.join(",")}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                  }}
                />
              </div>
            )}
            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertTriangle className="size-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </Card>

          {/* Result */}
          <Card className="lg:col-span-2 p-6">
            {!result && !loading && (
              <div className="h-full flex flex-col items-center justify-center text-center gap-2 py-12 text-muted-foreground">
                <Leaf className="size-10 opacity-40" />
                <p className="text-sm">Kết quả phân tích sẽ hiển thị ở đây</p>
              </div>
            )}
            {loading && (
              <div className="h-full flex flex-col items-center justify-center gap-3 py-12">
                <Loader2 className="size-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">AI đang xem xét lá lúa của bạn...</p>
              </div>
            )}
            {result && disease && (
              <div className="space-y-5">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Kết quả</p>
                  <h3 className="text-2xl font-bold mt-1">{disease.name}</h3>
                  <div className="mt-2 flex items-center gap-2">
                    <Badge variant="outline" className={severityBadge(disease.severity).cls}>
                      Mức độ: {severityBadge(disease.severity).label}
                    </Badge>
                    {disease.key === "normal" && <CheckCircle2 className="size-4 text-success" />}
                  </div>
                </div>

                {result.confidence < CONFIDENCE_THRESHOLD && (
                  <Alert variant="default" className="border-warning/40 bg-warning/10 text-warning-foreground">
                    <AlertCircle className="size-4" />
                    <AlertTitle>Độ tin cậy thấp</AlertTitle>
                    <AlertDescription className="text-sm">
                      Kết quả chỉ đạt {(result.confidence * 100).toFixed(1)}% — thấp hơn ngưỡng tin cậy ({(CONFIDENCE_THRESHOLD * 100).toFixed(0)}%).
                      Vui lòng tải lên ảnh khác rõ nét hơn để kiểm tra lại.
                    </AlertDescription>
                  </Alert>
                )}

                <div>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="text-muted-foreground">Độ tin cậy</span>
                    <span className="font-semibold">{(result.confidence * 100).toFixed(1)}%</span>
                  </div>
                  <Progress value={result.confidence * 100} />
                </div>

                <div>
                  <p className="text-sm font-semibold mb-1.5">Mô tả</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{disease.description}</p>
                  {result.treatment && (
                    <div className="mt-3 rounded-lg border bg-green-50 p-3">
                      <p className="font-semibold text-green-700">Khuyến nghị</p>
                      <p className="text-sm mt-1">{result.treatment}</p>
                    </div>
                  )}
                </div>

                <div>
                  <p className="text-sm font-semibold mb-2">Khuyến nghị xử lý</p>
                  <ul className="space-y-2">
                    {disease.recommendations.map((r, i) => (
                      <li key={i} className="flex gap-2 text-sm">
                        <span className="text-primary mt-0.5">•</span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* History + Stats */}
        {history.length > 0 && (
          <div className="grid lg:grid-cols-5 gap-6">
            <Card className="lg:col-span-3 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <History className="size-4 text-muted-foreground" />
                  <h3 className="font-semibold">Lịch sử nhận diện</h3>
                  <Badge variant="secondary">{history.length}</Badge>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => saveHistory([])}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                  Xóa hết
                </Button>
              </div>
              <div className="grid sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                {history.map((h) => {
                  const d = DISEASES[h.result.diseaseKey];
                  if (!d) return null;
                  const sev = severityBadge(d.severity);
                  return (
                    <button
                      key={h.id}
                      onClick={() => {
                        setPreview(h.image);
                        setResult(h.result);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="text-left flex gap-3 rounded-lg border border-border p-2 hover:border-primary/50 hover:bg-accent/30 transition-colors"
                    >
                      <img src={h.image} alt="" className="size-16 rounded-md object-cover shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm truncate">{d.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(h.result.confidence * 100).toFixed(0)}% • {new Date(h.ts).toLocaleString("vi-VN")}
                        </p>
                        <Badge variant="outline" className={cn("mt-1 text-[10px] py-0", sev.cls)}>
                          {sev.label}
                        </Badge>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>

            <Card className="lg:col-span-2 p-6">
              <h3 className="font-semibold mb-4">Thống kê bệnh</h3>
              <div className="space-y-3">
                {statEntries.map(([key, count]) => {
                  const d = DISEASES[key];
                  return (
                    <div key={key}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="truncate pr-2">{d.name}</span>
                        <span className="font-semibold tabular-nums">{count}</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all"
                          style={{ width: `${(count / maxCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        <footer className="text-center text-xs text-muted-foreground pt-4">
          Kết quả AI chỉ mang tính tham khảo. Vui lòng tham vấn kỹ sư nông nghiệp khi cần thiết.
        </footer>
      </main>
    </div>
  );
}
