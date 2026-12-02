# =========================
# DISEASE NAME MAPPING
# =========================

DISEASE_MAPPING_VI = {
    "bacterial_leaf_blight": "Bạc lá",
    "bacterial_leaf_streak": "Vằn vi khuẩn",
    "bacterial_panicle_blight": "Bông bạc",
    "blast": "Đạo ôn",
    "brown_spot": "Đốm nâu",
    "dead_heart": "Chết chồi",
    "downy_mildew": "Sương mai",
    "hispa": "Hispa",
    "normal": "Lá khỏe",
    "tungro": "Vàng lùn"
}

# =========================
# TREATMENT
# =========================

TREATMENT = {

    "bacterial_leaf_blight":
        "Phun Copper oxychloride và loại bỏ lá bệnh.",

    "bacterial_leaf_streak":
        "Giữ ruộng thông thoáng và sử dụng Validamycin.",

    "bacterial_panicle_blight":
        "Cắt bỏ bông bệnh và sử dụng Streptomycin.",

    "blast":
        "Sử dụng Tricyclazole và giảm lượng phân đạm.",

    "brown_spot":
        "Bón thêm kali và phun Propiconazole.",

    "dead_heart":
        "Kiểm soát sâu đục thân và vệ sinh đồng ruộng.",

    "downy_mildew":
        "Thoát nước tốt và sử dụng Metalaxyl.",

    "hispa":
        "Phun Cypermethrin và loại bỏ lá hại.",

    "normal":
        "Cây khỏe mạnh, tiếp tục chăm sóc bình thường.",

    "tungro":
        "Kiểm soát rầy xanh và sử dụng giống kháng bệnh."
}

# =========================
# SEVERITY
# =========================

def get_confidence_level(confidence):

    if confidence < 0.60:
        return "Thấp"

    elif confidence < 0.85:
        return "Trung bình"

    else:
        return "Cao"


# =========================
# GET TREATMENT
# =========================

def get_treatment(disease):

    return TREATMENT.get(
        disease,
        "Tham khảo chuyên gia nông nghiệp."
    )