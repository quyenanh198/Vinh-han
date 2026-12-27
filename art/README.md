# Vĩnh Hàn · Bàn giao hình ảnh 01

**Mốc thiết kế** [a3c0b8f](https://github.com/quyenanh198/Vinh-han/commit/a3c0b8feef3e612cda23464e50c09041a92cc2df). [Đề bài](../docs/ART_DIRECTION.md) · [Phân công](../docs/TOP_TIER_ROADMAP.md). ChatGPT tạo mới các bản PNG bằng ImageGen cho dự án. Tài liệu tham chiếu là mô tả class và script tạo hình trong repo. Không trích họa tiết từ game bên ngoài. Giữ bản nguồn raster trong art, không tải cả bảng vào game. Chưa có tệp 3D thay thế, bản dựng hoặc duyệt máy thật.

[Bản 02 · PNG tách lớp và điểm neo](LAYERS.md)

[Bản 03 · Lớp Băng bổ sung, hướng khiên và Brute](COMBAT.md)

[A-04 · Tài nguyên và đòn đặc trưng](A-04/v01/README.md) · [Đối chiếu 126 ảnh C-08](C08_REVIEW.md)

## A-00 · Nhận diện

![Năm nhân vật và bóng](A-00/v01/heroes.png)

Bản 1536×1024. Đọc từ trái qua phải. Băng có mũ tròn, tóc bạc và cụm tinh thể. Lửa có chóp gập và lửa dựng đứng. Cung có lông vũ và đường cung lớn. Chiến Sĩ có mào mũ, cạnh khiên rộng. Đấu Sĩ để tóc dựng và hai nắm đấm tách thân. Giữ hình khối này khi giảm họa tiết chỉ thêu. Hàng dưới là nghiên cứu bóng vẽ riêng. Không dùng để suy ra kích thước hitbox. Cần so lại với góc camera thật, đặc biệt Kiếm và tay Cung.

![Ký hiệu màu và xám](A-00/v01/signals.png)

Bản 1983×793. Ưu tiên chu vi nguy hiểm có răng hướng vào, tinh thể sáu cạnh, khiên hai viền, dấu cộng hồi phục và vòng gạch chéo. Hàng dưới mô tả cách đọc theo hình khối. Đây là mẫu xám minh họa, chưa phải phép đo tương phản. Low cần giữ đủ dấu hình kể cả khi không có bloom.

## A-01 · Băng

![Bảng hiệu ứng Băng](A-01/v01/ice.png)

PNG RGBA 1254×1254. Bảng nguồn 3×3, bước danh nghĩa 418 px. Gốc trên trái, số thứ tự theo hàng. Các quầng mờ lan qua ranh ô nên **không cắt lưới tự động**. Cần bản tách và thử viền trước khi dùng. Điểm neo tính theo phần ảnh hữu hình sau tách.

| Hàng | Trái | Giữa | Phải |
|---|---|---|---|
| 1 | Lõi, tâm 0.5/0.5 | Quầng, tâm lõi | Đuôi, đầu phải 0.95/0.5 |
| 2 | Dấu trên mục tiêu | Vết nứt tại điểm trúng | Mảnh vỡ tại điểm trúng |
| 3 | Gai, neo chân 0.5/1 | Vệt cong theo hướng vung | Tia lóe tại điểm trúng |

Lõi dùng alpha thông thường. Quầng bên dưới, tia sáng cộng màu ở mức nhẹ. Low chỉ giữ lõi, dấu và vết nứt. Ưu tiên rõ số cầu hơn kích thước quầng. Tham chiếu 1 cầu trong mẫu ngang, 3 cầu trong bảng nhân vật, 5 cầu trong mẫu dọc. Khi đủ dấu, tăng độ rõ của vết nứt trên mục tiêu. Chỉ phát mảnh vỡ khi nhận sự kiện phá băng. Không lấy số cầu làm số dấu.

## A-02 · Chiến Sĩ

![Khiên và phản công](A-02/v01/guard.png)

PNG RGBA 1254×1254. Bảng nguồn 2×2, bước danh nghĩa 627 px. Quầng cột phải chạm biên nên phải tách lại trước khi đóng gói. Neo tại tâm mặt khiên, không tính tia lóe. Bình thường dùng khiên viền đơn. Đỡ chuẩn hiện viền kép và sao. Cạn lực dùng khiên nứt xám. Phản công dùng kiếm chéo khi đòn phản công thực sự xảy ra. Không dùng kiếm chéo chỉ vì vừa bật khiên. Mẫu đứng yên cho Low và giảm chuyển động vẫn giữ đủ đường viền, vết nứt và dấu kiếm. Cung sàn 120° và tình huống đánh hụt bên hông cần bản riêng.

## A-05 · HUD giao tranh

![Bố cục ngang](A-05/v01/landscape.png)

[Ảnh dọc 910×1728](A-05/v01/portrait.png) · [Ảnh ngang 1817×866](A-05/v01/landscape.png). Hai cảnh minh họa phong cách, không cố định camera hoặc tỉ lệ boss. Không dùng làm ảnh quảng bá gameplay. Hình dọc minh họa ít nút hơn hình ngang. Khi tích hợp phải giữ đủ sáu vị trí gán của game theo bảng dưới, kể cả ô chưa học. Không thay đổi kỹ năng của người chơi khi xoay máy.

### Bố cục đầy đủ cho Claude

Đơn vị CSS px đề xuất. Lấy khung sau khi trừ vùng an toàn. Gốc ở góc trái trên. Tâm bên phải và dưới được mô tả bằng khoảng cách vào trong để thích nghi nhiều màn hình. Tọa độ là mục tiêu thử, cần đối chiếu tay thật.

| Thành phần | Dọc 390×844 | Ngang 844×390 |
|---|---|---|
| Máu và năng lượng | Trái 12, trên 12, rộng 186 | Trái 12, trên 10, rộng 176 |
| Bản đồ / tạm dừng | Phải 64, trên 12, bản đồ 72. Nút 44 sát phải cách 10 | Bản đồ 60, giữ nút 44 riêng |
| Cần di chuyển | Tâm cách trái 68, dưới 110, đường kính 104 | Trái 80, dưới 74, đường kính 100 |
| LMB / tự đánh | Tâm phải 62, dưới 88, đường kính 76 | Phải 62, dưới 72, đường kính 72 |
| RMB, Q, E | Tâm phải lần lượt 36, 92, 148. Dưới 216 | Phải 36, 92, 148. Dưới 190 |
| R, Space | Phải 92 và 148, dưới 160 | Phải 92 và 148, dưới 134 |
| Hai bình | Trái 156 và 212, dưới 40 | Phải 154 và 210, dưới 52 |

Ô phụ 48×48, khe 8. Trên khung hẹp hơn 360, ưu tiên dời bình, không thu vùng chạm dưới 44. Tách hai ngón ở hai nửa màn hình. Ô chờ hồi có mặt nạ hướng tâm và giây còn lại, thiếu năng lượng có giọt rỗng, khóa có ổ khóa, chưa gán có dấu cộng. Không dùng màu đơn độc. Khi xoay màn hình kiểm tra không giữ hướng cũ, không phát thêm chiêu. Cần thử cả 360×800, tablet và chuột/phím.

## Kiểm tra và việc còn mở

- Đã kiểm tra trực quan hình, số nhân vật và định dạng PNG. Hình dọc đã sửa từ sáu xuống năm cầu. Chưa có số liệu máy thật hoặc phép đo camera trong game.
- [Giao diện và so đồ](A-05/v02/README.md) · [Vùng và trùm](A-06/v01/README.md). Chờ tích hợp và kiểm tra lại trên máy.
- Claude giữ nguyên logic, tài sản đang chạy và save. Khi có bản tách, kiểm tra alpha trên nền sáng và tối, texture bleed, HUD ở tỷ lệ thật, chi phí vẽ, điểm phát và trạng thái giảm chuyển động. Ghi SHA và ảnh vào biên bản.

## Giữ thành và hướng dẫn

[A-07 · Đội và kết quả](A-07/v01/README.md) · [A-08 · Hướng dẫn và 6 lỗi cần kiểm lại](A-08/v01/README.md). Dùng khung đo riêng, không chia đều atlas.

[A-01 · So cầu và phá băng](A-01/v04/README.md) · [Kiểm kê PNG và nguồn](SOURCES.md).
