# Bàn giao 03 · Tín hiệu giao tranh

Nguồn do ChatGPT tạo bằng ImageGen cho Vĩnh Hàn từ [bảng Băng](A-01/v01/ice.png) và mẫu HUD tuyết. Hình minh họa tĩnh, không phải ảnh chụp hay kích thước va chạm. Giữ nguyên luật của [game](../game/game.js).

## A-01 · Ba lớp bổ sung

Cùng quy ước với [v02](LAYERS.md). PNG sRGB RGBA 1254×1254. Đã đo hình tại alpha trên 10%. Điểm neo tính trên ảnh nguồn, chiều dương Y đi xuống.

| Tệp | x, y, rộng, cao | Neo | Ý nghĩa |
|---|---|---|---|
| [Đuôi](A-01/v03/tail.png) | 167,476,911,354 | 1077,654 | Chóp trắng đặt sau lõi. Hướng mặc định sang phải. Theo tiếp tuyến chuyển động, giảm dần về trái. Tắt ở Low và giảm chuyển động |
| [Mảnh](A-01/v03/shard.png) | 473,141,309,941 | 628,612 | Đầu nhọn hướng lên. Dùng lại ở vài góc khác nhau quanh vết nứt. Không rải lên đường biên nguy hiểm |
| [Dấu](A-01/v03/mark.png) | 215,178,822,901 | 626,628 | Đặt trên mục tiêu, giữ viền sẫm. Sáu cánh là hình tuyết, số dấu thực đọc bằng số hoặc nấc riêng |

### Bảng nhịp phá băng đề xuất

| Mốc | Hình và thứ tự lớp | Phương án ít chuyển động |
|---|---|---|
| Chưa đủ dấu | Giữ điểm tích trên quái. Không phát vết nứt | Dấu tĩnh |
| Đủ 5 dấu | Nhấn đường biên dấu. Đừng đổi số cầu theo dấu | Dấu sáng đứng yên |
| Phá băng được xác nhận | Bỏ dấu đã tiêu. Hiện vết nứt đúng tâm mục tiêu | Hiện vết nứt, không rung |
| 0–80 ms sau khi phá | Mảnh bay tỏa ngắn phía trên lớp nứt, dưới lớp cảnh báo | Bỏ mảnh |
| 80–180 ms | Hạ độ đục và kết thúc, không lặp tia | Mờ một lần |

Các khoảng trên dành cho mỹ thuật. Không thêm thời gian khóa nhân vật. Đòn hụt, mục tiêu chết trước khi xác nhận hoặc đổi vùng không được phát bù.

## A-02 · Hướng khiên

![Đỡ thường, chuẩn và trúng sườn](A-02/v03/stance.png)

Bản 2172×724. Ba khung từ trái sang phải. Viền đơn hổ phách khi có thể đỡ. Viền kép với sao ngắn khi đỡ chuẩn thành công. Đòn ngoài hướng chỉ có dấu trúng sườn, không có tia đỡ. Khi hết lực chuyển sang cung xám đứt và [khiên nứt](A-02/v02/empty.png).

Cung sàn lấy hướng thật của nhân vật làm trục, trải từ −60° đến +60° trên mặt đất, không đo theo pixel sau phối cảnh. Hai viền cùng góc mở. Mốc 150 ms tính từ lúc khiên có hiệu lực. Tách dấu sẵn sàng khỏi tia xác nhận. Thử đòn trước mặt, từ sườn 90° và ngay hai bên biên 60°. Giảm chuyển động giữ viền, bỏ phóng và rung.

## A-03 · Brute

![Chuẩn bị, tăng áp lực và mất thế](A-03/v01/brute.png)

Bản 1774×887. Dùng dáng giơ tay, vết nứt nóng trên thân và dáng gục làm ba tín hiệu. Vòng trong tranh minh họa độ sáng và nét, **không dùng vòng đồng tâm quanh boss để xác định vùng trúng**.

- Địa chấn theo mã tại 91ca7a5 có 4 điểm hoặc 7 điểm khi thấp máu. Điểm đầu tọa độ người chơi lúc chọn, các điểm sau lệch ngẫu nhiên 1–5 đơn vị. Hiện cảnh báo cách nhau 160 ms, bán kính 1,7 và thời gian báo 1 giây cho từng điểm. Không ghép vùng trống giữa các điểm thành vùng đỏ.
- Mỗi vòng giữ biên liên tục, răng hướng vào và lòng đủ trong để thấy nền. Khi chồng, ưu tiên nét biên và mốc sắp chạm. Không dùng quầng đỏ trang trí mở rộng bán kính. Phân biệt đòn nhảy riêng bằng số liệu của đòn đó.
- Khi bị ngắt, xóa tín hiệu thuộc đợt bị hủy. Giữ cảnh báo đối thủ khác. Low giữ dáng và sao tĩnh. Không thay đổi sát thương, hồi chiêu hoặc lịch đòn.
- Còn chờ overlay trên bản dựng, kiểm tra chồng 7 vòng, HUD thật và điểm phát 5 model tại khởi động, 42% và hồi. Chưa có kết luận hiệu năng.
