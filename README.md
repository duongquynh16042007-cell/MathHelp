# MathHelp

**Học Đại số tuyến tính và Xác suất thống kê bằng mô hình tương tác.** Dự án của sinh viên ngành Công nghệ thông tin, Trường Đại học Thủy lợi.

### [Mở trang web →](https://raw.githack.com/duongquynh16042007-cell/MathHelp/Tiqi/MathHelp1_DSTT_XSTK/index.html)

Không cần cài đặt. Nếu hiện trang “One more step”, bấm **Open the page**.

![Trang giới thiệu MathHelp với đồ thị phép chiếu](MathHelp1_DSTT_XSTK/docs/images/trang-gioi-thieu.png)

## Có gì trong trang web

| Môn | Bài học | Câu luyện tập | Công cụ |
|---|---|---|---|
| Đại số tuyến tính | 13 | 78 | 3 |
| Xác suất thống kê | 14 | 84 | 4 |
| **Tổng** | **27** | **162** | **7** |

- **Bài học có mô phỏng:** kéo, chỉnh tham số và xem kết quả thay đổi ngay. Có thể đọc từng bước hoặc đọc toàn bài.
- **Luyện tập và thi thử:** câu hỏi ba mức độ, có gợi ý và lời giải. Đề thi thử tính giờ và tự nộp.
- **Theo dõi tiến độ:** biết bài nào đã thành thạo, câu nào cần làm lại.
- **Lớp học:** giảng viên tạo lớp, giao bài có hạn nộp và xem nội dung lớp còn yếu.
- **MathHelpAI:** hỏi bài, chấm bài giải và tạo câu hỏi mới khi có khóa Gemini.

| Bài học | Công cụ |
|---|---|
| ![Bài 9 với mô hình chiếu 3D](MathHelp1_DSTT_XSTK/docs/images/bai-hoc.png) | ![Công cụ khám phá phân phối](MathHelp1_DSTT_XSTK/docs/images/cong-cu.png) |

## Dùng trên mạng hay trên máy

| | Trên mạng | Trên máy |
|---|---|---|
| Bài học, luyện tập, công cụ, thi thử | Có | Có |
| Nơi lưu tiến độ | Trong trình duyệt | Tài khoản trên máy |
| Lớp học | Không | Có |
| Trò chuyện và chấm bài bằng Gemini | Không | Có, cần khóa riêng |

Khách học thử được bài 1 và một công cụ của mỗi môn. Để xem đủ các bài trên mạng, chọn **Đăng nhập** rồi chọn hồ sơ mẫu **Sinh viên**. Trang trên mạng dùng tên miền chung, nên đừng nhập mật khẩu thật hoặc thông tin cá nhân.

## Chạy trên máy

1. Cài [Node.js](https://nodejs.org). Bản đã kiểm thử là 26.15.1.
2. [Tải nhánh này về](https://github.com/duongquynh16042007-cell/MathHelp/archive/refs/heads/Tiqi.zip) rồi giải nén.
3. Trên Windows, nhấp đúp `MO-MATHHELP.bat` trong thư mục `MathHelp1_DSTT_XSTK`. Trên máy khác, chạy:

```
cd MathHelp1_DSTT_XSTK
node server.cjs
```

Sau đó mở <http://localhost:8781>. Dự án không cần cài thêm thư viện. Cách thêm khóa Gemini, tạo lớp và sao lưu dữ liệu nằm trong [hướng dẫn chi tiết](MathHelp1_DSTT_XSTK/README.md).

## Cấu trúc

```
MathHelp1_DSTT_XSTK/   Trang web, máy chủ và kiểm thử
├── js/, css/, assets/ Giao diện và nội dung bài học
├── server.cjs         Máy chủ và kết nối Gemini
├── accounts.cjs       Tài khoản, lớp học (SQLite)
├── tests/             Kiểm thử
└── docs/              Báo cáo hoàn thiện và các bản yêu cầu
docs/                  Tài liệu nghiên cứu và hồ sơ TLU AI Challenge 2027
```

Xem [báo cáo hoàn thiện](MathHelp1_DSTT_XSTK/docs/BAO_CAO_HOAN_THIEN.md) để biết phần đã làm, cách kiểm thử và giới hạn hiện tại. Các tài liệu trong [docs](docs) viết cho MathMotion AI, bản trước của dự án.

**Công nghệ:** HTML, CSS, JavaScript thuần, Node.js, SQLite, Gemini.
