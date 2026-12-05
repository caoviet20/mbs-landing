# Guidelines thiết kế và chỉnh sửa landing Membership

## Nguồn đang có hiệu lực

[CSS nền và component](../dist/styles.css), [typography](../dist/typography.css), [dữ liệu](../dist/content.js) và các controller trong `dist/` là nguồn thực thi. Giữ thứ tự styles.css rồi typography.css. Dùng hướng dẫn này cho các quyết định đã duyệt; tra giá trị/kích thước chính xác ở file sở hữu, không sao chép từ screenshot hoặc bộ export lịch sử.

Các ZIP design system có ngày trong tên là snapshot của nguồn được ghi trong manifest, không phải bản mới nhất của landing. Không dùng preview cũ để khôi phục case minh họa, nhịp 10 giây, media chờ hoặc bố cục section đã bỏ. Khi nâng một bộ export phải dùng cùng revision cho token, CSS, dữ liệu, component và preview; không trộn token mới với controller cũ. Không tự đổi toàn bộ hệ nhận diện khi sửa một component.

## Nút, slot và liên kết

- Làm theo [guidelines slot](membership-slot-guidelines.md). Trạng thái còn/hết slot thuộc `planAvailability`, không thuộc thiết kế cố định của gói Plus. Gói còn slot dùng xanh thương hiệu; hết slot dùng xám và nhãn “Hết Slot”, đồng thời khóa thao tác thật. Không dùng riêng opacity hoặc màu để giả `disabled`. Không áp dụng kiểu khóa đăng ký lên nút điều hướng case/feature vì chúng có ngữ cảnh riêng.
- Token `--disabled-background` và `--disabled-foreground` là màu trạng thái của nút đăng ký; giữ màu disabled khi hover/active. Giữ guard `openPlanDialog` và nhãn truy cập có tên gói. Không tự thêm hàng chờ hoặc sửa giá/quyền lợi khi cập nhật slot.
- Chữ xanh không đồng nghĩa với liên kết. “Định hướng kênh” trong dòng “Vào mục” là văn bản xanh, không có href, không gạch chân và không có hành vi nhấp. Dùng liên kết thật chỉ khi có đích điều hướng đã được duyệt.

## Case study

- Dữ liệu thật đã duyệt thuộc `membershipContent.stories`; không tạo số liệu, điểm xuất phát bằng 0 hoặc cam kết kết quả. Tab dùng nhóm ngành; tên thành viên nằm trong case. Một case hiển thị tại một thời điểm trong khối liền mạch; CTA chung nằm bên ngoài. Không thêm avatar, link ra kênh, dòng kết luận kết quả hoặc chú thích nguồn dưới bộ chọn đã được yêu cầu bỏ.
- Dùng `--type-story-title` cho tiêu đề và số nổi bật, không tăng token H2 của cả site. Giữ tiêu đề case nhỏ hơn tiêu đề section. Nhấn xanh cụm `titleHighlight`; phần “Sau khi vào Membership” chỉ in đậm các ý/số liệu có trong `afterHighlights`, không in đậm toàn bộ đoạn.
- Case một ảnh không có nhãn ảnh thừa. Case hai media có nhãn đúng ý nghĩa; hai kênh không tự diễn giải thành hai thời điểm. Chân gà dùng video chia sẻ và ảnh kênh: desktop hai khung bằng nhau, mobile giữ cách xếp dọc đã duyệt. Ngọc Liên phân biệt kênh cá nhân và spa. Giữ đủ ảnh, tối ưu WebP và lấy kích thước responsive từ `.story-phone`, không phóng ảnh điện thoại kín bề ngang.
- Dải tab mobile/tablet ghim dưới header trong phạm vi case. Ở vị trí bình thường giữ nền cũ; khi chồng nội dung, tab chưa chọn dùng cùng nền mờ với bảng so sánh, tab được chọn vẫn xanh nhạt. Giữ blur ở đúng ngữ cảnh, có fallback và tiền tố Safari; không phủ gradient màu toàn dải hoặc tạo viền sáng/glowing đã bị bỏ. Navbar chính vẫn nền đặc.
- Dải tab vẫn vuốt ngang nhưng ẩn scrollbar. Không dùng overflow hidden để chặn cuộn. Khi chủ động đổi case, đầu nội dung phải nằm dưới header và dải ghim; tự chuyển case không cuộn dọc trang.
- Nhịp tự chuyển là 15 giây. Bấm Trước/Sau dừng tự chuyển và giữ trạng thái khi đổi case, ra/vào viewport hoặc ẩn/hiện trang; chỉ thao tác tiếp tục chủ động trên tab hiện tại mới bật lại. Không biến việc chọn tab khác thành tự bật autoplay. Video TikTok đang phát/buffering phải tạm dừng tiến trình; đổi case phải dừng nguồn cũ. Giảm chuyển động không tự chạy. Controller và kiểm chứng thuộc [app.js](../dist/app.js) và [member-stories.test.cjs](../tests/member-stories.test.cjs).

## Hành trình học và media

- Giữ bốn bước trong một hành trình, không tạo thêm section đăng ký/hỗ trợ trùng nội dung. Desktop ghim phần hướng dẫn; mobile/tablet giữ timeline dọc. Trạng thái bước và neo dựa vào vùng đọc thực tế, không khóa theo hash. Giữ luồng đọc tự nhiên, không tạo khoảng cuộn giả hoặc khôi phục kiểu stacked/flip đã bỏ. Owner: [journey-scroll.js](../dist/journey-scroll.js) và [kiểm thử](../tests/journey-scroll.test.cjs).
- Định hướng kênh dùng ảnh hướng dẫn riêng ở bước 2. Showcase bước 3 lấy danh sách và thứ tự từ `data-feature-ids` trong [index.html](../dist/index.html), clip/poster từ `membershipContent.features`; không giữ một danh mục thủ công khác trong tài liệu.
- Clip showcase dùng native video, lặp tại chính thẻ, muted/playsinline, không có controls và không click để play/pause. Hết video không tự đổi thẻ. Dùng đúng poster khung hình đầu, không ảnh chồng/crossfade làm đổi crop. Chỉ phát media trong vùng nhìn thấy; giữ preload lân cận có giới hạn, bộ đệm khi quay lại và chế độ giảm chuyển động/tiết kiệm dữ liệu. Owner: [feature-showcase.js](../dist/feature-showcase.js) và [kiểm thử](../tests/feature-showcase.test.cjs).
- Giữ nguồn YouTube/TikTok/MP4 thật theo từng ngữ cảnh. Video giới thiệu cộng đồng không thay trích đoạn livestream. Chỉ dùng placeholder khi thực sự thiếu nguồn; không thêm nút phát giả. Không đọc số thành viên từ số học viên hoặc dùng kết quả case như lời hứa.

## Giá, chuyển động và khả năng truy cập

Giữ bảng so sánh và thanh nút ghim trong phạm vi bảng, không đè footer hoặc hiện khi menu/dialog mở. Các nút đăng ký dùng chung trạng thái slot và đúng hộp thoại gói; không tự chế URL/tham số checkout. Giá, kỳ hạn và quyền lợi cần được người phụ trách xác nhận khi thay đổi.

Không thêm chuyển động chỉ để trang khác bản cũ. Giữ native details/summary cho FAQ, mở nhiều câu độc lập, đảo chiều từ trạng thái đang hiển thị và fallback giảm chuyển động/thiếu Web Animations. Owner: [faq-accordion.js](../dist/faq-accordion.js) và [kiểm thử](../tests/faq-accordion.test.cjs). Cuộn dọc và neo thuộc [smooth-scroll.js](../dist/smooth-scroll.js); carousel ngang giữ khả năng vuốt và cuộn trang theo trục dọc. Giữ focus bàn phím và semantics gốc.

## Bàn giao

Kiểm tra thay đổi ở desktop và điện thoại, gồm trạng thái thường/chọn/disabled, sticky khi cuộn xuống và cuộn ngược, menu/dialog, reduced motion và khả năng tải media. Chạy kiểm thử ở `tests/` phù hợp với behavior đã chạm. Không cần thanh toán thật để kiểm tra UI.

Khi đồng bộ GitHub, đưa cả `dist/`, kiểm thử và `docs/` đi cùng revision; đừng bỏ guidelines vì chúng không nằm trong thư mục runtime. Push nguồn, xuất bản Sites, lưu editor LadiPage và cập nhật design system là các thao tác riêng. Một thao tác thành công không chứng minh các nơi còn lại đã đồng bộ. Xác nhận mã và nội dung thực sự được giữ sau khi tải lại editor LadiPage; trạng thái import DONE/quick preview không đủ bằng chứng. Giữ media đã host trên LadiPage và các adapter được kiểm chứng trong gói đồng bộ, không đưa token/credential vào mã hoặc tài liệu công khai.
