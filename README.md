# FlyDoBooks • FOUNDATION Toán 8 – Tập 2

Website tĩnh, thư mục gốc là thư mục triển khai. Chạy local bằng `python -m http.server 8080` rồi mở http://localhost:8080. Trên Vercel dùng Other, không có bước build. Trong Supabase Auth thêm URL gốc và đường dẫn /library.html vào danh sách chuyển hướng được phép. Dùng HTTPS ngoài localhost.

## Duyệt thử
Đăng ký, xác minh email và đăng nhập. Chủ dự án kiểm tra đúng người trong Authentication rồi chạy trong SQL Editor với UUID thật của người duyệt đã xác nhận. Không dùng câu lệnh này trên trình duyệt.

```sql
insert into flydo.access(user_id,book,reviewer)
select id,'toan-8-tap-2',true from auth.users
where id = '<UUID>'::uuid and email_confirmed_at is not null;
```

Trong Sách của tôi, người duyệt có thể tải bản PDF chính thức lần đầu lên bucket riêng flydo-books, đường dẫn toan-8-tap-2/book.pdf. Duyệt lại sự trùng khớp trang in, hình và ID. Các câu chưa có SVG chỉ dẫn về trang sách. Không đưa PDF, dữ liệu đề, ảnh chưa duyệt hay khóa quản trị lên GitHub.

## Vận hành
- Cấu trúc Supabase đã được khởi tạo riêng trên dự án. Không chạy lại các migration. Dữ liệu gốc lưu trong flydo.questions.body và flydo.exams.meta, dùng mã in sách làm khóa tra cứu. UUID biên tập nằm trong JSON. Chưa chốt thang điểm nên chỉ đếm số ý.
- Khi đã duyệt sách và hoàn tất hình, đặt books.stage thành published bằng quyền quản trị. Chỉ khi đó mới cho phép mở sách bằng mã. Để cấp một mã mới, chạy `select flydo.issue_code(365);` rồi giao mã trả về qua kênh riêng. Mã chỉ dùng một lần. Không lưu mã rõ vào kho mã nguồn.
- Khi có yêu cầu mua, quản trị viên kiểm tra public.flydo_requests và email tương ứng trong Authentication. Xác nhận giá và giao hàng thủ công. Chỉ cấp mã khi đã xác nhận, cập nhật state bằng quyền quản trị. Không có thanh toán trực tuyến tự động.
- Trang làm bài gọi flydo_book thông qua phiên Supabase. Các bảng nội dung không cấp quyền đọc trực tiếp cho trình duyệt. Tài khoản không có sách không được đọc đề. Thử mã đề 8211, câu 821119 và 839228, trả lời sai một ý rồi sửa để kiểm tra danh sách làm lại.
