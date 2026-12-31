# Biên bản đối chiếu phần Đọc toàn bài · Giải tích hàm nhiều biến

Đã đối chiếu toàn bộ 13 bài học (`$1`–`$13`) với tài liệu *Bài giảng môn Giải tích hàm nhiều biến*, TS. Nguyễn Hữu Thọ, Bộ môn Toán – Trường Đại học Thủy Lợi (2019–2020, 121 trang; quy ước **trang in = trang PDF − 1**).

- **Bỏ ngoài 13 bài lõi:** `$14 Tổng kết môn học. Đọc điểm quá trình` (đề cương tr. 4 / PDF tr. 5).
- **Ghi chú tự đọc ngoài 13 bài:** *Bài số 14 (tự đọc): Định lý Stokes* (tr. 105–110 / PDF tr. 106–111) và phần *Tổng kết & 4 đề tự luyện tập* (tr. 111–120 / PDF tr. 112–121) được nhắc ngắn để sinh viên biết phạm vi tự đọc, không tự ý trộn thành bài chính.
- **Hai chế độ đọc:** **Đọc toàn bài** và **Từng bước** dùng chung duy nhất dữ liệu `js/data-lessons.js`. Không bịa lý thuyết ngoài bài giảng; các lỗi in trong PDF được giữ đối chiếu trung thực và chú thích rõ trong trường `cautions` của từng bài.
- **Nhóm bài lõi (`CORE_IDS = [3, 6, 8, 12]`):** có 16 câu luyện tập/kiểm tra (`js/data-quizzes.js`, 4 câu mỗi bài lõi) kết hợp trắc nghiệm và nhập số.

| Bài | Tiêu đề trong bài giảng | Trang in (PDF) | Nội dung đã chuyển & kiểm chứng |
| --- | --- | --- | --- |
| 1 | Hệ tọa độ trong không gian ℝ³. Một số mặt cong trong ℝ³ | tr. 5–14 (PDF 6–15) | Giải tích véc tơ, hàm véc tơ, tốc độ, tiếp tuyến/pháp tuyến đơn vị, độ cong, mặt trụ, mặt tròn xoay và 6 mặt bậc hai không suy biến. Tính lại chuyển động trên elip `R(t)=(4 cos 2t, 3 sin 2t)`. |
| 2 | Hàm nhiều biến. Đạo hàm riêng. Mặt phẳng tiếp xúc | tr. 15–22 (PDF 16–23) | Miền xác định, giới hạn, liên tục, đường/mặt mức, đạo hàm riêng cấp 1–2, điều kiện đối xứng đạo hàm hỗn hợp, mặt phẳng tiếp xúc. Kiểm tra phản ví dụ `xy/(x²+y²)` không liên tục tại `(0,0)`. |
| 3 ★ | Vi phân. Đạo hàm theo hướng. Gradient | tr. 23–30 (PDF 24–31) | Số gia, bổ đề cơ bản, tính khả vi, vi phân toàn phần, đạo hàm theo hướng `D_u f = ∇f · u`, tính chất cực đại của `∇f`, tiếp diện và pháp tuyến mặt mức. Kiểm tra ví dụ `f(x,y,z)=x²−y+z²` tại `(1,2,1)`. |
| 4 | Đạo hàm hàm hợp. Đạo hàm hàm ẩn | tr. 31–35 (PDF 32–36) | Quy tắc dây chuyền (1 và nhiều biến), đạo hàm dưới dấu tích phân, định lý hàm ẩn cho `F(x,y)=c` và `F(x,y,z)=c`, đạo hàm hàm ngược. Kiểm tra lại VD1–VD9. |
| 5 | Bài toán cực trị tự do của hàm hai biến | tr. 36–42 (PDF 37–43) | Điểm dừng, điều kiện cần/đủ qua biệt số `D = AC − B²`, tìm GTLN/GTNN trên miền đóng bị chặn, trường hợp suy biến `D = 0`. Kiểm tra `x³+y³−3xy`, hộp không nắp `V=4` và `f=x³y³`. |
| 6 ★ | Cực trị có điều kiện | tr. 43–50 (PDF 44–51) | Phương pháp thế, nhân tử Lagrange (2 biến/1 ràng buộc, 3 biến/1 ràng buộc, 3 biến/2 ràng buộc), điều kiện đủ vi phân toàn phần cấp 2 `d²L`, bài toán trên miền `g(x,y) ≤ 0`. Kiểm tra lại VD1–VD5. |
| 7 | Tích phân bội hai và tích phân lặp | tr. 51–58 (PDF 52–59) | Tổng Riemann, thể tích khối trụ cong, miền thẳng đứng/nằm ngang đơn giản, đổi thứ tự lấy tích phân (VD6: `∫₀¹∫_{2y}² 4e^{x²}dxdy = e⁴ − 1`), diện tích và thể tích. |
| 8 ★ | Tích phân bội hai trong tọa độ cực. Đổi biến trong tích phân bội hai | tr. 59–71 (PDF 60–72) | Yếu tố diện tích `r dr dθ`, cardioid, tích phân Gauss, định thức Jacobi `J`, đổi biến tổng quát (VD12: `7 ln 2`), diện tích mặt cong `√(f_x²+f_y²+1)`, khối lượng/mô men/trọng tâm/mô men quán tính. |
| 9 | Tích phân bội ba | tr. 72–74 (PDF 73–75) | Định nghĩa, điều kiện tồn tại, tính chất, đưa về tích phân lặp qua phép chiếu lên `Oxy`. Kiểm tra tứ diện VD6 (`1/4`) và VD7 (`4`). |
| 10 | Đổi biến trong tích phân bội ba. Tọa độ trụ, tọa độ cầu. Ứng dụng | tr. 75–83 (PDF 76–84) | Hệ tọa độ trụ (`J = r`), cầu (`J = ρ² sin φ`), đổi biến tổng quát (VD1: `64π/3`), thể tích/khối lượng/mô men/trọng tâm (tứ diện đồng chất `(1/4,1/4,1/4)`). |
| 11 | Tích phân đường trong mặt phẳng | tr. 84–90 (PDF 85–91) | Trường véc tơ, công lực biến đổi, định nghĩa/điều kiện tồn tại/tính chất tích phân đường loại II, 3 trường hợp tham số hóa. Kiểm tra VD1 (`−1/4`), VD2–VD3 (`−2/15`), VD4 (`1`), VD5 (`π`). |
| 12 ★ | Sự không phụ thuộc đường lấy tích phân. Trường bảo toàn. Định lý Green | tr. 91–98 (PDF 92–99) | Trường gradient, hàm thế vị, định lý cơ bản cho tích phân đường, 3 mệnh đề tương đương, điều kiện cần/đủ trên miền đơn liên, Định lý Green và công thức diện tích `A = ½∮(−y dx + x dy)`. Kiểm tra VD6 (`2π`), VD7 (`12π`), VD10 (`xy²+x+C`). |
| 13 | Tích phân mặt | tr. 99–105 (PDF 100–106) | Gradient, toán tử `div`, thông lượng, định hướng mặt không kín/kín, tích phân mặt loại II, Định lý phân nhánh (Gauss). Kiểm tra VD6 (`4πR³`), VD7 (`3πa²b`), VD8 (`36`). |

## Chín lỗi in đã xác nhận trong bài giảng PDF (đã chú thích trong `cautions`)

1. **Bài 1 (tr. 8 / PDF tr. 9, VD1):** nhãn đầu trục lớn/nhỏ của elip `x²/16 + y²/9 = 1` khi tính tốc độ bị đổi chỗ. Thực tế `v(t) = √(28 sin²2t + 36)` đạt **nhỏ nhất 6** khi `sin 2t = 0` tại `(±4, 0)` (đầu trục chính) và **lớn nhất 8** khi `sin 2t = ±1` tại `(0, ±3)` (đầu trục phụ).
2. **Bài 2 (tr. 17 / PDF tr. 18, VD3):** mặt mức của `w = √(x²+y²+z²)` bị ghi là “khối cầu đồng tâm `x²+y²+z² = c`”. Chính xác là **mặt cầu đồng tâm** `x²+y²+z² = c²` (với `c > 0`).
3. **Bài 3 (tr. 30 / PDF tr. 31, VD4):** in nhầm ký hiệu `Δf` (Laplacian) thay vì `∇f` (toán tử nabla/gradient).
4. **Bài 5 (tr. 39 / PDF tr. 40, VD4 & tr. 42 / PDF tr. 43, VD7):** tại `M₂(1,1)` ghi `B = 3` thay vì `B = −3` (biệt số `D = 6·6 − (−3)² = 27` không đổi). Ở VD7 trên đường `y = −x` in `−x⁶ > 0`, đúng là `−x⁶ < 0` với `x ≠ 0`.
5. **Bài 6 (tr. 46 / PDF tr. 47, VD1 & tr. 49 / PDF tr. 50, VD5):** VD1 ghi `S = 2(√2/2)a = √2a` (thiếu thừa số `y`; đúng là `S_max = 2(√2/2 a)(√2/2 a) = a²`). VD5 ghi phương trình thứ ba là `2y − λ − μ = 0` thay vì `2z − λ − μ = 0` (điểm dừng `(7/3, 1/3, −5/3)` vẫn đúng).
6. **Bài 8 (tr. 60, 65, 66 / PDF tr. 61, 66, 67):** in nhầm `y = r cos θ` thay vì `y = r sin θ`.
7. **Bài 9 (tr. 74 / PDF tr. 75, VD7):** bước trung gian viết thiếu hệ số `1/2` khi lấy nguyên hàm `∫₀^{√(4−x)} y dy`, nhưng kết quả cuối `V = 4` (đvtt) vẫn đúng.
8. **Bài 10 (tr. 78 / PDF tr. 79, VD1 & tr. 82 / PDF tr. 83, VD7):** VD1 thiếu `+1` ở dòng biến đổi `x = u − v + 2w + 1` (Jacobian `J = 2` và thể tích `64π/3` không đổi). VD7 Cách 2 in nhầm “tọa độ trụ” (đúng là tọa độ cầu) và thiếu bình phương `ρ²` trong `r sin φ dρ dφ dθ` (đúng là `ρ² sin φ dρ dφ dθ`, kết quả cuối `4πa³/3` không đổi).
9. **Bài 12 (tr. 97 / PDF tr. 98):** in nhầm `F = Δf` thay vì `F = ∇f` (tương tự trang tổng kết tr. 116 / PDF tr. 117).

## Kiểm thử

- Kiểm tra tự động cấu trúc `js/data-lessons.js` (13 bài) và `js/data-quizzes.js` (16 câu): mọi câu `quickCheck` và trắc nghiệm có đúng 1 đáp án `correct: true`, tất cả `lessonId` đều khớp bài hợp lệ, không còn thuật ngữ Đại số tuyến tính trong giao diện và học liệu.
- Chạy `node --test tests/tutor.test.cjs` kiểm tra 3 nhóm bảo mật/cấu hình/giới hạn tần suất cho máy chủ `/api/tutor`.
- Không đính kèm PDF gốc hoặc đường dẫn tệp cục bộ trong tài liệu bàn giao.
