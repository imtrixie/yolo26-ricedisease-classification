export type Severity = "low" | "medium" | "high";

export interface DiseaseInfo {
  key: string;
  name: string;
  severity: Severity;
  description: string;
  recommendations: string[];
}

export const DISEASES: Record<string, DiseaseInfo> = {
  blast: {
    key: "blast",
    name: "Đạo ôn (Rice Blast)",
    severity: "high",
    description:
      "Bệnh do nấm Magnaporthe oryzae gây ra. Trên lá xuất hiện các vết bệnh hình thoi, tâm màu xám trắng và viền nâu. Bệnh phát triển mạnh trong điều kiện ẩm độ cao.",
    recommendations: [
      "Phun Tricyclazole hoặc Isoprothiolane.",
      "Giảm lượng phân đạm, bổ sung kali.",
      "Theo dõi ruộng thường xuyên sau mưa.",
      "Loại bỏ lá bị nhiễm nặng."
    ]
  },

  brown_spot: {
    key: "brown_spot",
    name: "Đốm nâu (Brown Spot)",
    severity: "medium",
    description:
      "Bệnh do nấm Bipolaris oryzae gây ra. Lá xuất hiện nhiều đốm tròn hoặc bầu dục màu nâu, thường xảy ra ở ruộng thiếu dinh dưỡng.",
    recommendations: [
      "Phun Propiconazole hoặc Mancozeb.",
      "Bón bổ sung kali và vi lượng.",
      "Giữ ruộng đủ nước.",
      "Vệ sinh tàn dư thực vật."
    ]
  },

  bacterial_leaf_blight: {
    key: "bacterial_leaf_blight",
    name: "Bạc lá (Bacterial Leaf Blight)",
    severity: "high",
    description:
      "Bệnh do vi khuẩn Xanthomonas oryzae gây ra. Lá bị vàng từ mép vào trong, sau đó khô trắng.",
    recommendations: [
      "Phun Copper Oxychloride.",
      "Không bón quá nhiều đạm.",
      "Loại bỏ lá bệnh.",
      "Sử dụng giống kháng bệnh."
    ]
  },

  bacterial_leaf_streak: {
    key: "bacterial_leaf_streak",
    name: "Vằn vi khuẩn (Bacterial Leaf Streak)",
    severity: "medium",
    description:
      "Lá xuất hiện các sọc nhỏ màu vàng nâu kéo dài theo gân lá do vi khuẩn gây ra.",
    recommendations: [
      "Giữ ruộng thông thoáng.",
      "Phun Validamycin theo hướng dẫn.",
      "Không tưới nước quá nhiều.",
      "Thu gom tàn dư sau thu hoạch."
    ]
  },

  bacterial_panicle_blight: {
    key: "bacterial_panicle_blight",
    name: "Bông bạc (Bacterial Panicle Blight)",
    severity: "high",
    description:
      "Bệnh gây hại trên bông lúa làm hạt lép, đổi màu và giảm năng suất đáng kể.",
    recommendations: [
      "Loại bỏ bông bị bệnh.",
      "Phun Streptomycin theo khuyến cáo.",
      "Giảm mật độ gieo trồng.",
      "Theo dõi ruộng trong giai đoạn trổ."
    ]
  },

  dead_heart: {
    key: "dead_heart",
    name: "Chết chồi (Dead Heart)",
    severity: "high",
    description:
      "Hiện tượng chồi non bị chết do sâu đục thân hoặc tác nhân gây hại khác, làm cây ngừng phát triển.",
    recommendations: [
      "Kiểm soát sâu đục thân.",
      "Vệ sinh đồng ruộng.",
      "Theo dõi ruộng định kỳ.",
      "Sử dụng thuốc bảo vệ thực vật theo hướng dẫn."
    ]
  },

  downy_mildew: {
    key: "downy_mildew",
    name: "Sương mai (Downy Mildew)",
    severity: "medium",
    description:
      "Bệnh làm lá xuất hiện lớp mốc trắng và vàng úa, phát triển mạnh trong điều kiện ẩm kéo dài.",
    recommendations: [
      "Cải thiện thoát nước.",
      "Phun Metalaxyl.",
      "Giảm mật độ trồng.",
      "Loại bỏ lá bị bệnh."
    ]
  },

  hispa: {
    key: "hispa",
    name: "Hispa",
    severity: "medium",
    description:
      "Sâu Hispa gây hại bằng cách ăn biểu bì lá, tạo các vệt trắng kéo dài làm giảm khả năng quang hợp.",
    recommendations: [
      "Phun Cypermethrin.",
      "Thu gom lá bị hại.",
      "Theo dõi mật độ sâu thường xuyên.",
      "Quản lý cỏ dại quanh ruộng."
    ]
  },

  tungro: {
    key: "tungro",
    name: "Vàng lùn (Rice Tungro)",
    severity: "high",
    description:
      "Bệnh virus làm cây lúa lùn, lá chuyển vàng cam và giảm mạnh năng suất.",
    recommendations: [
      "Nhổ bỏ cây bị bệnh.",
      "Diệt rầy xanh truyền bệnh.",
      "Sử dụng giống kháng.",
      "Gieo sạ đồng loạt."
    ]
  },

  normal: {
    key: "normal",
    name: "Lá khỏe mạnh",
    severity: "low",
    description:
      "Lá lúa không có dấu hiệu bệnh. Cây sinh trưởng và phát triển bình thường.",
    recommendations: [
      "Tiếp tục chăm sóc theo quy trình.",
      "Bón phân cân đối.",
      "Theo dõi sâu bệnh định kỳ.",
      "Duy trì quản lý nước hợp lý."
    ]
  }
};

export const DISEASE_KEYS = Object.keys(DISEASES);