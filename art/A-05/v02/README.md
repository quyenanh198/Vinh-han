# A-05 · Túi đồ, kỹ năng và chuyên môn

Ba mẫu tĩnh do ChatGPT tạo cho Vĩnh Hàn. Dùng để duyệt bố cục. Claude dựng từng thành phần bằng dữ liệu thật, không đưa cả ảnh vào game. Xem thêm [HUD dọc](../v01/portrait.png), [ngang](../v01/landscape.png) và [lỗi quan sát trên bản dựng](../../C08_REVIEW.md).

| Mẫu | Khi cầm dọc | Khi xoay ngang |
|---|---|---|
| [So đồ · 910×1728](bag.png) | Lọc, lưới 5 cột, hai món cùng dòng, nút cố định cuối màn hình | Lưới trái 48%, so đồ phải 52%, cuộn riêng |
| [Chuyên môn · 1774×887](mastery.png) | Hai nhánh xếp dọc, mô tả nút vừa chạm mở bên dưới, bộ đã lưu cuối bảng | Hai nhánh bên trái, chi tiết bên phải, không kéo ngang |
| [Bốn mẫu trạng thái · 1536×1024](states.png) | Một hộp mỗi lần, lề 16 | Căn giữa, rộng tối đa 420, phần mô tả được cuộn |

## Quyết định khi dựng

- Dùng khoảng an toàn của máy trước khi tính lưới. Tại 360 px, lề 16, bốn khe 8, mỗi ô rộng 59,2 px. Nhãn 16/22, số cùng độ rộng. Giữ nút ít nhất 44×44. Khi phóng chữ, giảm số cột và xếp hai thẻ so đồ thành hàng theo thuộc tính.
- Túi trống hiện túi mở. Khi kín khung, giữ nguyên kích thước ô và cuộn tiếp. Không suy ra giới hạn sức chứa. Chọn món bằng viền vàng và dấu chọn. Dùng tên, tài nguyên, bộ lọc và hành động thực sự có trong bản dựng. Số tiền, tên trượng, cấp, nút giữ và nhóm lọc trong hình chỉ minh họa. Không thêm đơn vị tiền hay cơ chế mới.
- Sát thương 128 → 146 ghi +18 ↑, máu 680 → 656 ghi −24 ↓. Nếu cùng giá trị ghi 0. Với 1 234 567 và −123 456, xuống dòng trước chênh lệch, giữ nguyên dấu với số. Tên dài như “Mặt Dây Lam Ngọc hiếm” được xuống dòng.
- Gắn ngọc vào kỹ năng tương thích. Đa Tiễn cần đạn, thêm hai mũi và giảm 25% sát thương ở mức cơ sở. Phân biệt ô trống (+), đang chọn (viền vàng), đã gắn (✓), đầy (chọn ngọc để xem), sai loại (tam giác và lý do). Số ô lấy từ kỹ năng. Không vẽ ổ ngọc trên vũ khí.
- Lõi Nhọn 2/3 minh họa bậc, còn cần điểm hợp lệ để nâng. Khi đủ 3/3 thay nút bằng “Đã tối đa”. Nút cuối khóa phải nêu điều kiện thật. Chỉ cho hoàn điểm tại trại khi đã tiêu điểm. Hộp xác nhận ghi số điểm hoàn theo dữ liệu. Mặc định chọn Hủy và trả tiêu điểm về nút gọi khi đóng. Không ghi đè bộ đã lưu khi chỉ xem.
- HUD ngang 844×390 ưu tiên nhịp chiến đấu. Gom nhóm nút mở bảng vào một nút, giữ bình và sáu ô chiến đấu riêng. Một dòng nhặt đồ ngoài tâm. Cảnh báo trùm được ưu tiên hơn thông báo nhặt đồ. Không che cầu thứ năm. [Tọa độ đề xuất](../../README.md).

## Phần cần xác minh

Đã xem ba PNG thu nhỏ và đối chiếu tên nhánh, ngọc, điều kiện hoàn điểm với dữ liệu ở 098ef72. Đây là bản raster phẳng. Chữ trong ảnh không phải nguồn dịch. Cần ảnh sau tích hợp cùng cảnh 360×800, 390×844, 844×390 và 1440×900, chữ 100% và 150%, thao tác thật khi xoay, đóng, hủy và chạm hai lần. Chưa nghiệm thu runtime. Gỡ đề xuất bằng cách bỏ liên kết đến v02, không cần đổi save.
