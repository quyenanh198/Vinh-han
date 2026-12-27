# Vĩnh Hàn · Đề bài đồ họa cho ChatGPT

Đây là yêu cầu thiết kế. Chưa có asset mới được nghiệm thu. [Roadmap](TOP_TIER_ROADMAP.md) giao toàn bộ code và tích hợp cho Claude.

## A-00 · Khóa ngôn ngữ hình ảnh

Giữ góc nhìn 3D hiện tại. Đề xuất nền lạnh ít bão hòa, nhân vật có mảng sáng rõ ở vai và vũ khí, tuyết sáng có viền bóng dưới chân. Phân biệt công kích bằng hình và độ sáng trước khi dùng màu. Thứ tự đọc từ quan trọng nhất là vùng sắp gây sát thương, hướng và trạng thái phòng thủ, mục tiêu, hiệu ứng gây sát thương, trang trí, vật phẩm chưa nhặt.

| Tín hiệu | Màu thử | Dấu hiệu vẫn thấy khi mất màu |
|---|---|---|
| Nguy hiểm | #FF6050 trên viền #321C29 | Chu vi liên tục, răng hướng vào tâm, đường thu thời gian |
| Băng | #8DEAFF | Lõi lục giác, vết nứt chia nhánh |
| Đỡ chuẩn | #FFE29A | Hai viền, khía hình khiên |
| Hồi phục | #80EDAD | Dấu cộng ngắn hướng lên |
| Không sẵn sàng | #8997AA | Vạch chéo, khoảng ngắt |

Đây là bảng thử, cần đo tương phản trên nền thật. Tránh dùng vùng tròn đỏ kín cho phép của người chơi. Nếu hiệu ứng quá dày, giảm lớp phụ và thời gian lưu tàn trước. Không rút ngắn thời gian cảnh báo.

**Ảnh gốc Claude cung cấp** cho từng cảnh bên dưới gồm ảnh sạch, ảnh có HUD, tên máy thật hoặc giả lập, SHA, seed nếu có, preset, zoom, tỷ lệ điểm ảnh, hướng màn hình và thời điểm trong chiêu. Ưu tiên 390×844, 844×390 và 1440×900. Chụp cùng tình huống ở Low và High. Chỉ so ảnh có điều kiện tương đương.

## Danh sách giao nhận

| Gói | Hình cần giao | Kiểm tra khi thu nhỏ hoặc chơi thật |
|---|---|---|
| A-00 | Một bảng 5 bóng nhân vật nhìn từ camera game, mỗi nhân vật trên nền tuyết và nền tối. Một bảng tín hiệu ở màu và thang xám | Nhận được vai trò qua vũ khí hoặc dáng. Nếu hai pháp sư trùng bóng, thử đầu trượng khác trước khi đổi toàn bộ model |
| A-01 Ice | Bảng 1, 3, 5 cầu. Tách lõi, quầng, đuôi và nứt vỡ. Ba khung trước, đúng và sau phá băng khi có vòng boss | Đếm được cầu khi không có trail. Phân biệt cầu bay quanh với dấu trên quái. Tắt bloom vẫn thấy lõi |
| A-02 Warrior | Ba trạng thái khiên thường, chuẩn, cạn. Hình cung 120°, hướng trước, đỡ hụt bên hông, phản công. Mẫu tĩnh riêng | Che màu và âm vẫn chỉ được hướng đỡ và trạng thái. Viền kép không mở rộng góc đỡ |
| A-03 Boss và clip | Cảnh Brute trước và sau đổi pha, vòng nối tiếp, ngắt do stagger. Bảng 5 hàng nhân vật × 3 cột khởi động, 42%, hồi. Đánh dấu điểm tay và gốc hiệu ứng | Kiểm tra che khuất dưới cầu, loot, số sát thương và thanh máu. Ghi riêng sai xương, sai tư thế và sai mốc sự kiện |
| A-04 Class | Fire, Archer, Brawler mỗi class một bảng đòn thường và chiêu đặc trưng. Năm bộ icon tài nguyên đầy, thiếu, sẵn sàng theo B-02 | Không vẽ trạng thái game chưa hỗ trợ. Nhận ra lửa người chơi cạnh cảnh báo đỏ và phân biệt hai class cận chiến |
| A-05 HUD và đồ | Thanh kỹ năng, túi, so đồ, gem, mastery, respec. Mẫu trống, đầy, khóa, đủ điều kiện, lỗi. Bản dọc và ngang | Tiếng Việt dài, số lớn và dấu âm không cắt. Dành chỗ cho safe area, chạm và chỉ báo đang chọn |
| A-06 Vùng và boss | Mỗi vùng một bảng vật liệu mặt đất, vật cản, lối đi, điểm thoát, silhouette boss và cảnh đổi pha | Xem từ góc game phân biệt được chướng ngại với nền. Vòng cảnh báo có viền rõ tại cạnh sáng và tối |
| A-07 Siege | Bản tuyến, chân dung đồng minh, biểu tượng vai trò, dự báo wave, nâng cấp, kết quả thắng/thua | Nhìn được tuyến bị uy hiếp, mục tiêu và lý do mất căn cứ trong cảnh đông |
| A-08 Beta | Bảng lỗi trước/sau, icon hướng dẫn, chữ và mẫu giảm chuyển động. Phiên bản Low không dùng bloom, trail hoặc rung để truyền tin | Ghi rõ lỗi theo máy, cảnh và mức độ. Kiểm tra lại sau tích hợp |
| A-09 Release | Ảnh gameplay thật theo tỉ lệ kênh phát hành đã chọn, key art riêng, danh sách nguồn và giấy phép | Tách minh họa khỏi ảnh gameplay. Chỉ sử dụng tính năng có trong bản được duyệt |

## Chuẩn file đề xuất

- Mỗi gói có bản nguồn có thể sửa, ảnh xem trước trên nền sáng và tối, bản xuất riêng từng lớp cần tích hợp. Ví dụ `art/A-01/v01/ice_orb_core.png`. Không sửa trực tiếp dữ liệu đã đóng gói.
- Icon gốc SVG hoặc PNG 512×512, bản kiểm tra 24/32/48 px. FX thử từ PNG RGBA 256×256, pivot giữa với quầng, ghi rõ pivot của tia và điểm phát. Ghi quy ước alpha, thứ tự lớp, chế độ hòa màu dự kiến. Điều chỉnh kích thước sau đo.
- Mẫu 3D có mặt trước, nghiêng, sau và góc chơi. Giữ tỉ lệ cạnh mô hình cũ, ghi trục hướng, vị trí chân, điểm cầm và phần không được xuyên. Claude kiểm tra Idle/Run/Cast và điểm phát. Không đổi tên xương ngầm.
- Ưu tiên tái dùng rig và hình khối cũ để giảm rủi ro lệch clip. Đổi model mới cho phép khác biệt lớn hơn nhưng cần kiểm tra lại dáng, tải, bộ nhớ và chuyển động. Quyết định sau A-00.
- Nếu duyệt bằng ảnh tĩnh, chỉ ghi đạt bố cục. Cần video hoặc phiên chơi để duyệt nhịp, và số đo thiết bị để duyệt hiệu năng.

## Phiếu duyệt dùng lại

| Trường | Nội dung cần điền |
|---|---|
| Gói và nguồn | Mã, phiên bản, người tạo, quyền sử dụng, link nguồn và bản xuất |
| Điều kiện | SHA, thiết bị, thật/giả lập, hệ điều hành, trình duyệt, cảnh, zoom, preset, giảm chuyển động |
| Bằng chứng | Ảnh trước/sau, video có mốc thời gian, JSON nếu đo, mô tả người chơi nhận ra gì |
| Kết quả | Đạt, cần sửa hoặc chưa đủ bằng chứng cho từng tiêu chí. Tách rõ lỗi asset, lỗi code và thiếu máy |
| Bàn giao | Người nhận tiếp, file bị ảnh hưởng, PR tích hợp, cách quay lại bản trước |
