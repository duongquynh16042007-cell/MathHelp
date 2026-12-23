# MathHelp — Phiên bản 2 độc lập 1 tệp (`MathHelp2`)

MathHelp (**Nhìn thấy Toán, hiểu được bản chất**) là ứng dụng web học **Đại số tuyến tính** trực quan theo nhịp 6 bước tương tác, giúp sinh viên chạm vào mô hình 3D/2D để thấy ma trận biến đổi không gian trước khi chốt công thức.

Nhánh **`MathHelp2`** (tạo từ nhánh `DuongQuynh`) lưu trữ **giao diện mới độc lập gói gọn trong đúng 1 tệp `index.html`** (tương ứng bản chạy cục bộ `http://127.0.0.1:8790/`).

Toàn bộ HTML, CSS, JavaScript, 13 chương bài giảng, đồ họa Canvas 3D/2D và ngân hàng 36 câu luyện tập đều nhúng sẵn trong `index.html` — không thư viện ngoài, không CDN, không backend và không cần bước build.

## Xem trực tuyến (dành cho người xem bên ngoài)

- **Giao diện trực tuyến (`index.html`) — Raw.Githack:** https://raw.githack.com/duongquynh16042007-cell/MathHelp/MathHelp2/index.html
- **Xem dự phòng (HTMLPreview):** https://htmlpreview.github.io/?https://github.com/duongquynh16042007-cell/MathHelp/blob/MathHelp2/index.html
- **GitHub (nhánh `MathHelp2`):** https://github.com/duongquynh16042007-cell/MathHelp/tree/MathHelp2

> *Lưu ý:* GitHub Pages chỉ xuất bản trực tiếp 1 nhánh cho mỗi kho mã nguồn. Các liên kết Raw.Githack và HTMLPreview phía trên giúp người khác xem trực tiếp đồng thời cả hai giao diện trên nhánh `MathHelp1` và `MathHelp2` mà không cần cài đặt hay cấu hình thêm. (Nếu muốn dùng tên miền `github.io` riêng cho nhánh này, vào **Settings → Pages → Source: Deploy from a branch → Branch: `MathHelp2` / `(root)`**; khi đó đường dẫn sẽ là `https://duongquynh16042007-cell.github.io/MathHelp/`.)

## Phạm vi màn hình

Tất cả 5 màn hình và 2 hộp thoại tiện ích được tích hợp trong cùng tệp `index.html` (chuyển đổi tức thì qua thanh điều hướng phía trên):

| STT | Màn hình / Chế độ           | Vị trí trong `index.html` | Đối tượng sử dụng       |
| --- | --------------------------- | ------------------------- | ----------------------- |
| 1   | Lộ trình 13 chương & 3D     | Tab **Lộ trình**          | Sinh viên / Người tự học |
| 2   | Bài học trực quan 6 bước    | Tab **Bài học**           | Sinh viên               |
| 3   | Phòng mô phỏng 3D & 2D      | Tab **Mô phỏng**          | Sinh viên / Giảng viên  |
| 4   | Luyện tập & Đề tổng hợp     | Tab **Luyện tập**         | Sinh viên               |
| 5   | Ứng dụng & Hỗ trợ GV        | Tab **Hướng dẫn học**     | Sinh viên / Giảng viên  |
| 6   | Chế độ trình diễn 3 phút    | Nút **▶ Demo 3 phút**     | Giám khảo / Thuyết trình |

## Màn hình 1 — Lộ trình 13 chương & Sân khấu 3D (`Lộ trình`)

**Mục đích:** Giới thiệu phương pháp học trực quan, cho phép thử xoay mô hình 3D ngay trang đầu và theo dõi tiến độ học 13 chương.

### Chức năng chính

- Sân khấu 3D trực tiếp nhân ma trận 3×3 thật lên khối lập phương đơn vị, trục cơ sở `e₁, e₂, e₃` và véc tơ `v → Av`, kèm 6 preset nhanh.
- Thanh tiến độ tự học cục bộ (`0 / 13` chương), gợi ý chương tiếp theo và nút **Đặt lại tiến độ**.
- Lưới lộ trình **13 chương theo đúng trình tự** (Bài 1 *Véc tơ – Ma trận* → Bài 13 *Chéo hóa và ma trận giả nghịch đảo*).

## Màn hình 2 — Bài học trực quan 6 bước (`Bài học`)

**Mục đích:** Hướng dẫn người học đi từ trực giác hình học đến công thức và kiểm chứng cho từng bài trong 13 chương.

### Chức năng chính

- Nhịp 6 bước nhất quán: *Tình huống & Dự đoán → Mô hình tương tác → Bản chất bằng lời → Công thức & Ví dụ kiểm chứng → Luyện tập (2 câu/bài) → Ứng dụng, Lỗi thường gặp & Tóm tắt*.
- Dải 4 thông số trực tiếp (telemetry), hộp **Điều vừa thay đổi trên hình**, thanh trượt tham số và nút **Phát lại / Tạm dừng**.
- Danh sách mục tiêu **Bạn sẽ nắm được** tự động tích dấu theo bước đang học.
- **Gia sư AI (Chế độ minh họa — chưa kết nối mô hình AI)** với 3 nấc gợi ý (*Gợi ý nhẹ*, *Gợi ý tiếp*, *Giải thích đầy đủ*) kèm bộ kiểm chứng phép tính 2×2 bằng JavaScript xác định.

## Màn hình 3 — Phòng mô phỏng 3D & 2D (`Mô phỏng`)

**Mục đích:** Cung cấp công cụ thí nghiệm hình học Đại số tuyến tính theo quy ước véc tơ cột `Av`.

### Chức năng chính

- **Mô phỏng 3D (3×3):** xoay không gian Oxyz bằng chuột/chạm/nút bàn phím, bật/tắt lưới Oxy, thanh trượt *Trước → Sau*, 7 preset 3D, chỉnh từng phần tử ma trận 3×3, hiển thị `det(A)`, `rank(A)` và **bảng tọa độ tĩnh** hỗ trợ tiếp cận.
- **Mô phỏng 2D (2×2 & Định thức):** 5 preset chuẩn (*Giữ nguyên*, *Quay 90° ngược chiều kim đồng hồ*, *Co giãn*, *Phản xạ qua trục Ox*, *Chiếu lên trục Ox*), giải thích diện tích `|det|`, lật hướng (`det < 0`) và ép phẳng (`det = 0`).
- **4 Mô phỏng theo chương:** Hệ 2 phương trình giao điểm, ĐLTT/`span`, Bình phương tối thiểu (OLS) và Elip SVD.

## Màn hình 4 — Luyện tập & Đề tổng hợp (`Luyện tập`)

**Mục đích:** Giúp sinh viên tự kiểm chứng kiến thức sau khi học.

### Chức năng chính

- **Đề kiểm tra tổng hợp 10 câu** mô phỏng cấu trúc đề tự luyện và bài tập môn học, chấm điểm tức thì kèm lời giải và liên kết quay lại ôn đúng chương.
- **Ngân hàng 26 câu theo 13 chương** có bộ lọc theo từng bài.

## Màn hình 5 — Hướng dẫn học & Chế độ Demo 3 phút (`Hướng dẫn học`, `▶ Demo 3 phút`)

**Mục đích:** Kết nối lý thuyết với ứng dụng thực tế, hỗ trợ giảng viên dạy trên lớp và trình diễn nhanh sản phẩm.

### Chức năng chính

- 5 nhóm ứng dụng thực tế ghi rõ **Giả định – Công thức – Giới hạn mô hình**.
- Gợi ý tổ chức lớp học, câu hỏi thảo luận và lỗi sinh viên hay mắc (không cần đăng nhập).
- Tổng hợp minh bạch nguồn tài liệu tham khảo và các lỗi in đã rà soát.
- Cửa sổ **Demo 3 phút** gồm 5 chặng tương tác (giới thiệu → 3D xoay trực tiếp → Gia sư AI minh họa → câu hỏi kiểm chứng → giá trị & giới hạn MVP), có *Tạm dừng / Bắt đầu lại / Bỏ qua*.

## Các tệp chính

- `index.html` — toàn bộ ứng dụng độc lập duy nhất (HTML, CSS, JavaScript, 13 chương, Canvas 3D/2D và 36 câu luyện tập; 0 phụ thuộc ngoài).
- `.nojekyll` — tắt xử lý Jekyll khi triển khai trên GitHub Pages.
- `README.md` — tài liệu giới thiệu, hướng dẫn chạy thử và đường dẫn xem trực tuyến.

## Chạy thử

1. Tải tệp `index.html` về máy và **bấm đúp (double-click)** để mở trực tiếp bằng Chrome/Edge/Firefox — không cần cài đặt hay chạy máy chủ.
2. (Tùy chọn) Mở bằng **Live Server** trong VS Code.
3. Thử các thao tác:

- **Lộ trình:** bấm đổi preset 3D ngay trang đầu để thấy khối lập phương biến đổi và `det(A)` cập nhật.
- **Bài học:** mở Bài 1 → kéo thanh trượt → đi qua Bước 1 đến Bước 6 → thử 3 mức gợi ý Gia sư AI minh họa.
- **Mô phỏng:** chuyển sang tab *Mô phỏng 2D* và bấm lần lượt *Quay 90°*, *Phản xạ qua trục Ox*, *Chiếu lên trục Ox*.
- **Demo & Tiện ích:** bấm **▶ Demo 3 phút**, mở **🔍 Tìm**, thử đổi **Sáng / Tối** và bật **Giảm chuyển động**.

## Thiết kế và trình bày

- Kho mã nguồn chính: https://github.com/duongquynh16042007-cell/MathHelp
- Nhánh gốc tham chiếu: https://github.com/duongquynh16042007-cell/MathHelp/tree/DuongQuynh
- Nhánh `MathHelp2`: https://github.com/duongquynh16042007-cell/MathHelp/tree/MathHelp2
- Phiên bản đối chiếu đa trang (`MathHelp1`): https://github.com/duongquynh16042007-cell/MathHelp/tree/MathHelp1

## Giới hạn bản demo

Đây là **bản mẫu MVP giáo dục độc lập** chạy hoàn toàn phía trình duyệt (không đại diện website chính thức của trường đại học nào). **Gia sư AI** đang hoạt động ở **Chế độ minh họa** (gợi ý biên soạn sẵn và bộ kiểm chứng JavaScript xác định — chưa kết nối mô hình AI trực tuyến). Lời giải bài tập do MathHelp biên soạn/kiểm chứng phục vụ tự học (cần giảng viên rà soát nếu dùng chính thức). Tiến độ chỉ lưu cục bộ trong `localStorage` của thiết bị hiện tại và **không** đồng bộ với backend.
