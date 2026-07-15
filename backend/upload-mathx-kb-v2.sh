#!/usr/bin/env bash
# ============================================================
# Upload MathX KB - VERSION 2 (with detailed pricing + schedule)
# ============================================================
# Chạy khi bot đang chạy (npm run dev)
# ============================================================

set -e

API_URL="http://localhost:3001"
TENANT_ID="mathx"

echo "================================================"
echo "  Upload MathX KB v2 (chi tiết học phí + lịch)"
echo "================================================"
echo ""

if ! curl -s $API_URL/health > /dev/null 2>&1; then
  echo "❌ Bot chưa chạy. Mở Git Bash khác, cd vào backend, chạy: npm run dev"
  exit 1
fi
echo "✅ Bot đang chạy"

# Cập nhật tenant whitelist
TENANT_FILE="src/middleware/tenantContext.js"
if [ -f "$TENANT_FILE" ]; then
  if ! grep -q "'mathx'" "$TENANT_FILE"; then
    sed -i "s/const VALID_TENANTS = new Set(\[/const VALID_TENANTS = new Set(['mathx', /" "$TENANT_FILE"
    echo "✅ Đã thêm tenant 'mathx' vào whitelist"
  else
    echo "✅ Tenant 'mathx' đã có sẵn"
  fi
fi

upload_faq() {
  local title="$1"
  local content="$2"
  curl -s -X POST "$API_URL/api/kb/upload" \
    -H "Content-Type: application/json" \
    -H "x-tenant-id: mathx" \
    -d "{\"title\": \"$title\", \"content\": \"$content\"}" > /dev/null
  echo "   ✓ $title"
}

echo ""
echo "→ Upload KB MathX v2..."

# === GIỚI THIỆU CHUNG ===
upload_faq "MathX là gì" "MathX (Thích Học Toán) là nền tảng học Toán online do thầy Trần Hữu Hiếu sáng lập, chuyên về Toán tiểu học và Toán cấp 2 (lớp 1 đến lớp 9). Phương pháp MathX: phát triển tư duy cho HS từ yếu đến trung bình, luyện Toán nâng cao và luyện thi HSG cho HS khá, giỏi. Toàn bộ chương trình được giảng dạy 100% bởi thầy Trần Hữu Hiếu. Thuộc Công ty TNHH Công Nghệ và Giáo Dục ETC, mã số thuế 0110449623."

upload_faq "Người sáng lập MathX" "MathX được sáng lập bởi thầy Trần Hữu Hiếu (Chú Tiểu Thích Học Toán). Thầy phụ trách chuyên môn CLB Toán MATHSPACE, sáng lập MathX.vn và Trường Toán online MATHX. Toàn bộ chương trình học tại MathX được giảng dạy 100% bởi thầy Trần Hữu Hiếu."

upload_faq "Các lớp MathX dạy" "MathX dạy Toán từ lớp 1 đến lớp 9, bao gồm: Mầm non (làm quen con số, rèn sự tập trung); Lớp 1-5 (Học tốt hàng tuần, Toán nâng cao chuyên đề, Toán tư duy Singapore); Lớp 6-9 (Học tốt Toán, Toán nâng cao - HSG, bài toán chọn lọc); Ôn thi vào lớp 6 (trường chuyên CLC); Ôn thi vào lớp 10; Toán quốc tế (Singapore, IQ); Luyện thi: ViOlympic, IMAS, IMSO, SEAMO, IMC, ASMO, ITMC, FMO, SASMO, HKIMO, VTMO, IKMC, TIMO, AMO, AMC."

# === HỌC PHÍ (CHI TIẾT) ===
upload_faq "Học phí MathX bao nhiêu" "Học phí MathX: 120.000đ/buổi học. Đóng học phí 3 tháng 1 lần (theo quý). Ví dụ: nếu học 2 buổi/tuần, học phí 1 quý = 120.000đ x 2 buổi x 12 tuần = 2.880.000đ. Để biết học phí chính xác cho khóa cụ thể, liên hệ hotline 0912.698.216 hoặc 1900 2609."

upload_faq "Học phí lớp 1-5 tại MathX" "Học phí MathX: 120.000đ/buổi, đóng 3 tháng 1 lần. Học sinh có thể chọn 1-3 buổi/tuần tùy nhu cầu. Ví dụ: 2 buổi/tuần x 12 tuần x 120.000đ = 2.880.000đ/quý. Liên hệ 0912.698.216 để được tư vấn gói học phù hợp."

upload_faq "Học phí ôn thi vào 6 hoặc 10" "Học phí các khóa ôn thi vào lớp 6 hoặc vào lớp 10 tại MathX: 120.000đ/buổi, đóng 3 tháng/lần. Khóa ôn thi thường học 2-3 buổi/tuần. Ví dụ: 3 buổi/tuần x 12 tuần x 120.000đ = 4.320.000đ/quý. Liên hệ 0912.698.216 để được tư vấn lộ trình ôn thi phù hợp."

upload_faq "Cách thanh toán học phí" "Học phí MathX đóng 3 tháng 1 lần (theo quý). Phương thức thanh toán: chuyển khoản ngân hàng, ví điện tử (Momo, ZaloPay), hoặc qua mục 'Thanh toán' trên website https://mathx.vn. Chi tiết liên hệ hotline 0912.698.216."

# === LỊCH HỌC (CHI TIẾT) ===
upload_faq "Lịch học MathX chi tiết" "Lịch học MathX:\n- Tối các ngày từ Thứ 2 đến Thứ 6 (KHÔNG học tối Thứ 7):\n  + Ca 1: 18h00 - 19h30\n  + Ca 2: 19h30 - 21h15\n- Sáng Thứ 7 và Chủ Nhật:\n  + Ca 1: 8h00 - 9h30\n  + Ca 2: 9h45 - 11h15\n- Chiều Thứ 7 và Chủ Nhật:\n  + Ca 1: 14h00 - 15h30\n  + Ca 2: 15h45 - 17h15\nMỗi buổi học 1 giờ 30 phút."

upload_faq "Lịch học tối tại MathX" "Lịch học tối tại MathX (Thứ 2 đến Thứ 6, không học tối Thứ 7):\n- Ca 1: 18h00 - 19h30\n- Ca 2: 19h30 - 21h15\nMỗi buổi 1h30. Học sinh chọn ca cố định khi đăng ký lớp."

upload_faq "Lịch học cuối tuần tại MathX" "Lịch học cuối tuần (Thứ 7 và Chủ Nhật):\n- Sáng:\n  + Ca 1: 8h00 - 9h30\n  + Ca 2: 9h45 - 11h15\n- Chiều:\n  + Ca 1: 14h00 - 15h30\n  + Ca 2: 15h45 - 17h15\nMỗi buổi 1h30."

upload_faq "Học sinh có linh hoạt đổi buổi không" "Học sinh chọn buổi cố định khi đăng ký lớp (ví dụ: tối Thứ 3 ca 1). Tuy nhiên, nếu có việc bận, học sinh có thể linh hoạt chọn buổi khác trong tuần — chỉ cần báo trước qua nhóm Zalo lớp. Lớp học vẫn cố định, không đổi phòng liên tục."

upload_faq "Học qua ClassIn hay video" "MathX có 2 hình thức học:\n1. Học trực tiếp qua ClassIn (live class): học sinh tham gia lớp học online theo lịch cố định, tương tác trực tiếp với giáo viên. Tỷ lệ 1 giáo viên : 10-12 học sinh/lớp.\n2. Học qua video có sẵn: học sinh đăng ký tài khoản trên web mathx.vn, có thể xem lại video bài giảng bất cứ lúc nào."

upload_faq "Có giáo viên phụ đạo không" "Có. Mỗi lớp học trực tiếp qua ClassIn có tỷ lệ 1 giáo viên : 10-12 học sinh, đảm bảo giáo viên theo sát từng em. Ngoài ra có nhóm Zalo lớp để PHHS nhận thông tin, trao đổi với giáo viên, và hỗ trợ bài tập."

upload_faq "Có nhóm Zalo lớp không" "Có. Mỗi lớp tại MathX có 1 nhóm Zalo riêng để: PHHS nhận thông tin lịch học, bài tập, kết quả học tập; trao đổi trực tiếp với giáo viên; hỗ trợ giải đáp thắc mắc. Học sinh mới được thêm vào nhóm Zalo sau khi đăng ký."

upload_faq "Sĩ số 1 lớp MathX" "Mỗi lớp học trực tiếp qua ClassIn tại MathX có sĩ số 10-12 học sinh/lớp. Tỷ lệ 1 giáo viên : 10-12 HS đảm bảo giáo viên theo sát từng em, đặc biệt với HS yếu cần phụ đạo thêm."

# === KHÓA HỌC ===
upload_faq "Lớp 5 tại MathX" "Lớp 5 tại MathX gồm: Học tốt hàng tuần; Toán nâng cao; Ôn thi vào cấp 2. Đây là lớp quan trọng để chuẩn bị cho kỳ thi vào lớp 6 trường chuyên/CLC. MathX có khóa ôn thi vào 6 trường THCS Giảng Võ, Trần Đại Nghĩa và nhiều trường chuyên khác. Học phí 120.000đ/buổi, đóng 3 tháng/lần."

upload_faq "Ôn thi vào lớp 6" "Khóa Ôn thi vào lớp 6 tại MathX: Luyện tập theo chuyên đề; Thực chiến các bài thi thử; Ôn luyện đề thi trường chuyên, CLC (Giảng Võ, Trần Đại Nghĩa). Có khóa Đánh giá năng lực (ĐGNL) vào 6. Học phí 120.000đ/buổi, đóng 3 tháng/lần. Học qua ClassIn 1:10-12 HS."

upload_faq "Ôn thi vào lớp 10" "Khóa Ôn thi vào lớp 10 tại MathX: Luyện tập theo chuyên đề; Thực chiến các bài thi thử; Có đề thi thử riêng cho TP.HCM, Hà Nội; Mỗi đề có chữa chi tiết. Học phí 120.000đ/buổi, đóng 3 tháng/lần."

upload_faq "Toán quốc tế tại MathX" "MathX dạy Toán quốc tế: Toán Singapore (lớp 2-5); Toán IQ; Luyện thi: TIMO, IKMC, VTMO, HKIMO, SASMO, FMO, ITMC, ASMO, AMO, IMC, SEAMO, IMSO, AMC, IMAS, VIOLYMPIC. Mỗi kỳ thi có lộ trình riêng, chuyên đề nâng cao sát với đề thi. Học phí 120.000đ/buổi."

# === ĐĂNG KÝ + HỖ TRỢ ===
upload_faq "Cách đăng ký học MathX" "Cách đăng ký học tại MathX:\n1. Truy cập https://mathx.vn → click 'Đăng ký'\n2. Điền: Email, tên PHHS, tên HS, lớp, SĐT\n3. Chọn khóa học và lịch học phù hợp (sáng/chiều/tối, Thứ 2-6 hoặc cuối tuần)\n4. Thanh toán học phí 3 tháng (120.000đ/buổi)\n5. Tài khoản kích hoạt ngay, được thêm vào nhóm Zalo lớp\nLiên hệ 0912.698.216 để được tư vấn."

upload_faq "Học thử miễn phí" "MathX có chương trình học thử miễn phí 5 ngày cho học sinh mới đăng ký tài khoản trên web. Được xem video bài giảng có sẵn. Để học thử lớp live qua ClassIn, liên hệ 0912.698.216 để sắp xếp."

upload_faq "Hotline MathX" "MathX có các hotline:\n- Tổng đài CSKH: 1900 2609\n- Hỗ trợ học phí/đăng ký: 0912.698.216\n- Trường Toán Online MATHX: 0971113163\n- CLB Toán Tư Duy MATHX: 0912698216"

upload_faq "Học sinh yếu có học được không" "Có. Định hướng của MathX là 'phát triển tư duy cho HS từ yếu đến trung bình'. Thầy Trần Hữu Hiếu xây dựng bài giảng dễ hiểu, đi từ cơ bản đến nâng cao. Sĩ số lớp nhỏ (10-12 HS/lớp) giúp giáo viên theo sát từng em. Có nhóm Zalo hỗ trợ PHHS."

upload_faq "Khóa nâng cao cho HS giỏi" "MathX có các khóa Toán nâng cao và luyện thi HSG cho HS khá giỏi: Toán nâng cao theo chuyên đề (lớp 1-9); Luyện thi HSG cấp thành phố/quốc gia; Luyện thi các kỳ thi quốc tế (TIMO, IMAS, IMSO, SASMO). Học phí 120.000đ/buổi, đóng 3 tháng/lần."

upload_faq "MathX có app di động không" "MathX hoạt động qua website https://mathx.vn, hỗ trợ đầy đủ trên điện thoại, máy tính bảng. Học trực tiếp qua ứng dụng ClassIn (tải trên App Store/Google Play). Video bài giảng xem trên web."

echo ""
echo "================================================"
echo "  ✅ UPLOAD HOÀN TẤT!"
echo "================================================"
echo ""
echo "Đã upload 26 FAQ chi tiết cho MathX."
echo ""
echo "Test bot (sau khi đổi TENANT_ID='mathx' trong widget):"
echo "  1. Mở browser: http://localhost:3001/widget/chat-widget-demo.html"
echo "  2. Test câu hỏi:"
echo "     - 'Học phí MathX bao nhiêu?'"
echo "     - 'Lịch học tối thế nào?'"
echo "     - 'Lịch học cuối tuần?'"
echo "     - 'Có linh hoạt đổi buổi không?'"
echo "     - 'Sĩ số 1 lớp bao nhiêu?'"
echo "     - 'Có nhóm Zalo không?'"
echo "     - 'MathX dạy những lớp nào?'"
