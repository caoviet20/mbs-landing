# Guidelines cập nhật slot Membership

## Quy tắc hiển thị

Trạng thái do người phụ trách xác nhận; không suy ra từ số thành viên hoặc thời gian. Website không tự đếm slot.

| Tình trạng gói | Nội dung nút | Màu và thao tác |
| --- | --- | --- |
| Còn slot | “Đăng Ký” ở bảng so sánh; “Đăng ký Membership” hoặc “Đăng ký Membership Plus” ở thẻ giá | Xanh, bấm được để mở đúng hộp thoại gói |
| Hết slot | “Hết Slot” | Xám, có thuộc tính `disabled`, không mở hộp thoại hoặc chuyển sang thanh toán |

Áp dụng đồng thời tại thẻ giá, hàng nút trong bảng so sánh trên desktop và thanh nút ghim đáy trên điện thoại. Mỗi gói có trạng thái độc lập; khi cả hai còn slot thì cả hai nút đều xanh. Các CTA chung dẫn đến phần giá vẫn giữ nguyên. Không thay giá, quyền lợi hoặc URL thanh toán khi cập nhật slot; không đổi nút hết slot thành danh sách chờ nếu chưa có yêu cầu riêng.

## Cách cập nhật

1. Sửa `planAvailability` ở đầu [dist/content.js](../dist/content.js). `standard` là Membership; `plus` là Membership Plus. `true` nghĩa là còn slot, `false` là hết slot. Thiếu khóa hoặc giá trị khác `true` sẽ bị khóa đăng ký.

   ```js
   planAvailability: { standard: true, plus: false },
   ```

   Ví dụ khi mở lại Plus: đổi `plus` thành `true`. Khi đóng Membership: đổi `standard` thành `false`. Hai cờ là nguồn trạng thái dùng chung cho tất cả nút; không sửa riêng nút trong bảng so sánh.

2. Giữ hai nút thẻ giá trong [dist/index.html](../dist/index.html) khớp cấu hình để trạng thái ban đầu đúng trước khi JavaScript chạy. Nút hết slot có `disabled`, nhãn `.plan-button-label` là “Hết Slot”, `aria-label` nêu tên gói và “Hết Slot”, icon có `hidden`; nút còn slot bỏ `disabled`, dùng lớp `button-primary`, khôi phục nhãn đăng ký và hiện icon. Giữ `data-plan`, `data-signup-label` và span nhãn. JavaScript sẽ đồng bộ lại tất cả nút từ cấu hình.

3. Đổi cache key `content.js`, `app.js` hoặc `styles.css` trong HTML nếu file tương ứng thay đổi. Không tạo bản cấu hình riêng cho desktop/mobile. [dist/app.js](../dist/app.js) sở hữu `isPlanAvailable`, `configurePlanButton` và `openPlanDialog`; chốt kiểm tra trong dialog phải được giữ để gói hết slot không thể mở qua đường gọi khác. [dist/styles.css](../dist/styles.css) sở hữu màu và trạng thái disabled; không chỉ đổi màu để giả trạng thái khóa.

## Kiểm tra và bàn giao

Chạy từ gốc repo:

```sh
node --test tests/plan-availability.test.cjs
node --test tests/*.test.cjs
node --check dist/app.js
git diff --check
```

Trên desktop và điện thoại, kiểm tra cả ba nơi có nút: gói còn slot màu xanh và mở đúng tên/giá trong hộp thoại; gói hết slot màu xám, ghi “Hết Slot”, không bấm được và không kích hoạt bằng bàn phím. Kiểm tra trạng thái hover không làm nút khóa chuyển xanh. Không cần thanh toán thật để kiểm tra.

Khi push GitHub phải đưa cả cấu hình, HTML fallback, CSS/controller thay đổi, kiểm thử và file guidelines này. Push GitHub chỉ lưu nguồn, không tự xuất bản Site hoặc đồng bộ LadiPage. Xuất bản Site và lưu lại editor LadiPage theo quy trình dự án khi được yêu cầu; xác nhận bản mới đã lưu sau khi tải lại editor. Bản sao LadiPage cần cùng cấu hình slot, không giữ trạng thái cũ.
