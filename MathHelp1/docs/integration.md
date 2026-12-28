# Bảng tích hợp giao diện với API

Nhánh nền: `MathHelp1`, SHA `d4f4c3ace2c38775878ea9a0ad76189994e7d0b3`.
Mọi API nằm dưới `/api/v1`. Cột "Ca kiểm thử" ghi tệp trong `tests/`.

| Màn hình | Hành động | Hàm cũ (localStorage) | API mới | Khách | Ca kiểm thử |
|---|---|---|---|---|---|
| Mọi trang | Biết ai đang đăng nhập | `getCurrentUser` | `GET /auth/session`, rồi `/me/settings`, `/me/progress` | `user: null` | e2e/account |
| Mọi trang | Đổi Sáng/Tối | `updateSettings` | `PATCH /me/settings` | Lưu ở `mathhelp_guest_prefs_v2` | e2e/tools, e2e/learning |
| `register.html` | Đăng ký nhanh | `registerAccount` | `POST /auth/register` | Có | api/auth, e2e/account |
| `create-account.html` | Tạo tài khoản 3 bước | `registerAccount` | `POST /auth/register` (cùng service) | Có | api/auth, e2e/account |
| `login.html` | Đăng nhập, ghi nhớ | `loginAccount` | `POST /auth/login` | Có | api/auth, e2e/account |
| `login.html` | Demo 1 chạm → vào với tư cách khách | `loginQuickDemo` (bỏ) | Không gọi | Có | e2e/account |
| `login.html`, `settings.html` | Đăng xuất | `logoutAccount` | `POST /auth/logout` | Không | api/auth, e2e/account |
| `app.html`, `index.html` | Đổi chế độ hiển thị | `setRole` | `PATCH /me` (`viewMode`) | Chỉ xem, lưu trên máy | e2e/account |
| `app.html#/lesson/:id` | Mở bài | `touchLesson` | `PUT /me/progress/lessons/:id` `open` | Không lưu | api/learning, e2e/learning |
| `app.html#/lesson/:id` | Chưa học / Đang học / Hoàn thành | `setLessonStatus` | `PUT /me/progress/lessons/:id` `set_status` | Nhắc đăng nhập | api/learning, e2e/learning |
| `app.html#/lesson/:id` | Kiểm tra nhanh cuối bài | Chạy trên máy | Không gọi, không tính điểm | Có | Không có ca riêng |
| `app.html#/overview` | Xem tiến độ, tiếp tục học | `getSummary` | `GET /me/progress` | 0/54 | api/learning, e2e/learning |
| Tổng quan, `settings.html` | Đặt lại tiến độ | `resetProgress` | `DELETE /me/progress` | Ẩn hoặc khóa nút | api/learning, e2e/learning |
| `app.html#/practice` | Tải 107 câu | `MATHHELP_QUIZZES` (bỏ) | `GET /quizzes` | Có | unit/grading, api/learning |
| `app.html#/practice` | Xem gợi ý | Có sẵn trong tệp | `GET /quizzes/:id/hint` | Có | api/learning, e2e/learning |
| `app.html#/practice` | Kiểm tra đáp án | `recordQuizResult(id, đúng/sai)` | `POST /quizzes/:id/attempts` | Chấm, không lưu | unit/grading, api/learning, e2e/learning |
| `app.html#/tools/*` | Phép chiếu, SVD, Cholesky | Chạy trên máy | Không gọi | Có | e2e/tools |
| `index.html#gop-y` | Gửi góp ý | `addFeedback` | `POST /feedback` | Gửi được | api/learning, e2e/learning |
| `index.html#gop-y` | Xem góp ý của mình | `getState().feedbackNotes` | `GET /me/feedback` | Chỉ thấy góp ý vừa gửi, mất khi tải lại | api/learning, e2e/learning |
| `settings.html#account` | Sửa hồ sơ, avatar | `updateProfile` | `PATCH /me` | Mời đăng nhập | api/auth, e2e/account |
| `settings.html` | Cài đặt giao diện | `updateSettings` | `PATCH /me/settings` (gộp 350 ms) | Lưu trên máy | api/learning, e2e/learning |
| `settings.html` | Khôi phục mặc định | `resetSettings` | `DELETE /me/settings` | Lưu trên máy | api/learning, e2e/learning |
| `settings.html` | Xuất JSON | `exportAllData` | `GET /me/export` | Khóa nút | api/learning, e2e/learning |
| `settings.html` | Nhập JSON | `importProgressAndSettings` | `POST /me/import` xem trước, rồi ghi | Khóa nút | api/learning, e2e/learning |

## Dữ liệu còn trên trình duyệt

| Khóa localStorage | Nội dung |
|---|---|
| `mathhelp_guest_prefs_v2` | Tùy chọn hiển thị của khách |
| `mathhelp_theme_hint_v2` | Chỉ theme và accent, để trang không nháy màu khi tải; xóa khi đăng xuất |
| `mathhelp_demo_state_v1` | Dữ liệu bản demo cũ. Không tự đọc vào tài khoản, không tự xóa. Trang Cài đặt có nút để người dùng chủ động nhập |

`changePassword` có trong mã cũ nhưng không có nút nào gọi, nên đã bỏ cùng `hashLocalSecret`.
