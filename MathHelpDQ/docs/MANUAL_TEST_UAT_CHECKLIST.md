# Checklist Kiểm thử Thủ công (Manual Test) & Kịch bản UAT — MathHelp1

> **Quy tắc trung thực:** Chỉ ghi `Pass` khi đã thực thi trực tiếp và đính kèm bằng chứng. Không tự điền kết quả UAT hoặc số liệu hài lòng giả định.

---

## Phạm vi ngày 22/12/2026

Chỉ thực hiện kiểm thử tự động local. [Playwright](./evidence/2026-12-22-tests.txt) đã dùng hai phiên trình duyệt, gồm một phiên cảm ứng mô phỏng 390×844. **UAT trên hai thiết bị vật lý vẫn BLOCKED**. Các dòng Pending chưa có người thực hiện thủ công. Không nhập token, nội dung thư, cookie hoặc ảnh chứa mật khẩu vào hồ sơ.

| Kiểm tra bổ sung khi có URL thật | Cách đối chiếu | Trạng thái |
|---|---|---|
| Desktop → điện thoại | Đăng ký và xác minh trên desktop, đổi Dark và Emerald, hoàn thành Bài 9, giải qc-9 và q9-2. Đăng nhập trên điện thoại qua HTTPS, đối chiếu 1/13 bài, 1/16 câu và giao diện. | BLOCKED |
| Điện thoại → desktop | Đổi cỡ chữ trên điện thoại, tải lại desktop. Kiểm tra cookie mh_session có HttpOnly, Secure, SameSite=Lax, mh_csrf có Secure và đọc được từ ứng dụng. Chỉ ghi thuộc tính. | BLOCKED |
| Email và khôi phục | Dùng hộp thư do nhóm kiểm soát. Kiểm tra URL chính thức, SPF, DKIM, DMARC và khả năng dùng link đúng một lần. Xác nhận phiên thiết bị kia bị thu hồi khi đổi mật khẩu. | BLOCKED |
| Biên bản | Ghi UTC, phiên bản, hai thiết bị và trình duyệt, mã test, kết quả quan sát và đường dẫn bằng chứng đã che dữ liệu cá nhân. Xóa tài khoản thử khi kết thúc. | BLOCKED |

## 1. Bảng Checklist Kiểm thử Thủ công (Mục 15)

| Test ID | Điều kiện tiên quyết | Các bước thực hiện | Kỳ vọng | Kết quả thực tế | Pass / Fail / Blocked | Bằng chứng |
|---|---|---|---|---|---|---|
| `MT-01` | Server chạy với DB đã seed | Mở `register.html`, đăng ký tài khoản mới (`user1@example.edu.vn`, mật khẩu ≥ 8 ký tự). Mở `create-account.html`, đăng ký tài khoản thứ 2 qua đủ 3 bước. | Cả hai luồng cùng tạo tài khoản `role=student`, tự đăng nhập bằng cookie `HttpOnly`, chuyển sang `app.html#/overview`. | *(Chờ chạy thủ công trên môi trường thật / đã phủ tương đương ở Playwright E2E local)* | `Pending (Manual)` | `pytest tests/e2e/test_playwright_e2e.py` |
| `MT-02` | `user1@example.edu.vn` đã tồn tại | Đăng ký lại bằng đúng email `USER1@EXAMPLE.EDU.VN`. | Server trả `409`, hiển thị lỗi trùng email, không mất dữ liệu đã nhập. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-03` | `user1` đã tồn tại | Mở `login.html`, nhập sai mật khẩu. | Server trả `401`, hiển thị thông báo sai thông tin, không đăng nhập được. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-04` | Đã đăng nhập | Thu hồi hoặc cho hết hạn session (hoặc xóa cookie `mh_session`), bấm lưu tiến độ ở `app.html`. | Server trả `401`, hiển thị thông báo phiên hết hạn yêu cầu đăng nhập lại, không báo lưu thành công. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-05` | Đã đăng nhập | Vào `settings.html#account`, đổi mật khẩu (mật khẩu cũ + mới ≥ 8 ký tự). Đăng xuất rồi đăng nhập lại bằng mật khẩu cũ và mới. | Đổi mật khẩu thành công, phiên thiết bị khác bị thu hồi; mật khẩu cũ bị từ chối, mật khẩu mới vào được. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-06` | Đăng nhập tài khoản `student` | Dùng DevTools/curl gọi `GET /api/v1/admin/feedback` và gửi `PATCH /api/v1/me/profile` kèm `"role": "admin"`. | `/admin/feedback` trả `403`; `PATCH /me/profile` trả `422`, vai trò vẫn là `student`. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-07` | Đã đăng nhập | Mở `app.html#/lesson/9`, chuyển bước, bấm `✓ Hoàn thành`, quay lại `app.html#/overview`, reload trang. | Dashboard tách rõ `Tự đánh dấu đã đọc: 1 / 13 bài`, reload vẫn giữ nguyên. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-08` | Đã đăng nhập | Mở `app.html#/practice`, câu `q9-2`: nhập sai `99` → Kiểm tra → bấm Thử lại → nhập đúng `6` (hoặc `12/2`) → Kiểm tra. | Lần 1 báo sai + lời giải; lần 2 báo đúng + lưu cả 2 attempt trong lịch sử, điểm luyện tập tăng lên `1 / 16`. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-09` | Đã đăng nhập | Double-click nhanh nút `Kiểm tra đáp án` ở câu `q9-1`. | Nút bị disable khi đang gửi và cùng `operation_id` được server deduplicate → chỉ tạo đúng 1 attempt. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-10` | Đang nhập bài tập / form góp ý | Refresh trang khi đang thao tác hoặc bấm back/forward hash route. | Không crash JS, giữ đúng route, bài tập đã nộp trước đó vẫn còn từ server. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-11` | Có `user1` (có tiến độ) và `user2` (mới) | Đăng xuất `user1`, đăng nhập `user2` trên cùng trình duyệt. | `user2` thấy `0 / 13 bài`, `0 / 16 câu`, cài đặt mặc định — không lộ bất kỳ dữ liệu nào của `user1`. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-12` | Có key `mathhelp_demo_state_v1` trên trình duyệt | Vào `settings.html#data`, bấm Xuất JSON và thử Nhập dữ liệu local cũ 2 lần liên tiếp. | File export không chứa mật khẩu/hash/tài khoản khác; import lần 2 báo đã nhập (chống trùng), điểm local không thành điểm chính thức. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-13` | Đã đăng nhập | Ở `settings.html`, đổi sang Dark Charcoal + Accent Emerald + cỡ chữ Lớn → reload → mở trình duyệt ẩn danh đăng nhập lại cùng tài khoản. | Cả 2 trình duyệt đều hiển thị Dark + Emerald + cỡ chữ Lớn đồng bộ từ máy chủ. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-14` | Ở `index.html#gop-y` | Gửi góp ý hợp lệ (≥ 8 ký tự), sau đó thử gửi nội dung rỗng. | Gửi hợp lệ trả mã góp ý và lưu DB; nội dung rỗng báo lỗi rõ, không gửi lên server. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-15` | Ở 3 trang công cụ `#/tools/*` | Thử ma trận 0, ma trận thiếu hạng cột `VD 2 Bài 9`, ma trận không đối xứng `[[1,2],[4,10]]`, ô nhập chữ `abc` và bấm `Kiểm chứng máy chủ`. | Ô sai viền đỏ báo lỗi; ma trận thiếu hạng không đảo `AᵀA`; không đối xứng không chạy Cholesky; server trả invariants đạt và `credits_awarded = false`. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-16` | Viewport `390×844` & bàn phím | Mở sidebar mobile, thao tác Tab/Enter/ArrowLeft/ArrowRight ở Bài 9, bật `prefers-reduced-motion: reduce`. | Không tràn ngang, nút dễ chạm, phím mũi tên chuyển bước đúng, hoạt ảnh tắt khi bật reduced-motion. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-17` | DevTools chọn Offline | Đang ở `app.html#/practice`, bật Offline rồi bấm `Kiểm tra đáp án`. | Báo lỗi mất kết nối, **không** báo đã lưu thành công, giữ nguyên đáp án người dùng vừa nhập. | *(Chờ xác nhận thủ công)* | `Pending (Manual)` | — |
| `MT-18` | Chạy Docker Compose (`postgres`) | Tạo tài khoản, làm 1 bài tập, chạy `docker compose restart app db`, tải lại trình duyệt. | Tài khoản, tiến độ đọc, điểm luyện tập và cài đặt còn nguyên 100% nhờ PostgreSQL volume. | `PostgreSQL và Uvicorn đã restart trên máy local. Chưa chạy Docker Compose hoặc thiết bị thật.` | `Blocked` | [Nhật ký tự động local](./evidence/2026-12-22-drill.txt), chờ kiểm thử thủ công |

---

## 2. Kịch bản UAT ngắn dành cho Sinh viên thử nghiệm (10–15 phút)

> **Lưu ý đạo đức & trung thực:** Chỉ ghi nhận phản hồi thật từ người tham gia tự nguyện. Để trống phần kết quả cho tới khi thực sự tổ chức buổi thử nghiệm.

### Hướng dẫn người điều phối
1. Cung cấp đường dẫn Staging (hoặc local tunnel) và giải thích đây là bản thử nghiệm, sinh viên có thể dùng email thử nghiệm và xóa tài khoản sau buổi thử.
2. Quan sát sinh viên tự thực hiện **5 nhiệm vụ** không gợi ý trước:
   - **Nhiệm vụ 1:** Tạo tài khoản mới (tùy chọn đăng ký nhanh hoặc 3 bước) và đổi sang chủ đề Tối trong Cài đặt.
   - **Nhiệm vụ 2:** Mở **Bài 9 (Phép chiếu & Bình phương tối thiểu)**, đọc qua các bước và làm câu tự kiểm tra nhanh ở cuối bài.
   - **Nhiệm vụ 3:** Mở **Công cụ Phép chiếu**, nạp **Ví dụ 2 (thiếu hạng cột)** và bấm **Kiểm chứng máy chủ**.
   - **Nhiệm vụ 4:** Vào **Luyện tập**, lọc theo Bài 9, giải tối thiểu 2 câu (1 trắc nghiệm + 1 nhập số), sau đó tải lại trang (F5) kiểm tra kết quả còn lưu không.
   - **Nhiệm vụ 5:** Đăng xuất, đăng nhập lại (hoặc trên điện thoại) kiểm tra bảng Tổng quan & gửi 1 góp ý thật ở trang chủ.

### Bảng ghi nhận UAT thực tế *(chưa có dữ liệu — để trống cho người thực hiện)*
| Mã người thử (ẩn danh) | Thiết bị / Trình duyệt | Nhiệm vụ hoàn thành (1–5) | Điểm gây vướng mắc quan sát được | Góp ý nguyên văn |
|---|---|---|---|---|
| *(Chưa thu thập)* | — | — | — | — |
