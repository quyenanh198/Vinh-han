# Bàn giao 02 · Các lớp Băng và khiên

Bản v02 vẽ lại từng phần từ hai bảng [Băng](A-01/v01/ice.png) và [Chiến Sĩ](A-02/v01/guard.png) do ChatGPT tạo bằng ImageGen cho Vĩnh Hàn. Mỗi liên kết là một PNG sRGB RGBA riêng 1254×1254. Đây là bản nguồn để Claude đóng gói. Không tải trực tiếp cả bảy bản lớn vào game.

Đo trên file thực. Vùng hình dùng ngưỡng alpha trên 10%, ghi theo x, y, rộng, cao từ góc trên trái. Điểm neo tính theo pixel của ảnh gốc, trước mọi thao tác cắt. Có thể còn pixel mờ dưới ngưỡng ở mép. Để dư vùng đệm và kiểm tra nền trắng, đen khi tạo atlas.

| Tệp | Vùng hình | Neo | Sử dụng |
|---|---|---|---|
| [Lõi](A-01/v02/core.png) | 258,191,738,855 | 627,619 | Alpha thường, giữ ở Low |
| [Quầng](A-01/v02/halo.png) | 267,264,718,716 | 626,622 | Sau lõi, cộng sáng nhẹ, tắt ở Low |
| [Vỡ băng](A-01/v02/crack.png) | 196,202,866,849 | 629,626 | Đúng điểm trúng, sau tín hiệu phá băng |
| [Đỡ](A-02/v02/normal.png) | 289,172,675,895 | 627,620 | Khiên hoạt động |
| [Đỡ chuẩn](A-02/v02/perfect.png) | 174,162,904,872 | 626,598 | Hai viền và sao, giữ tâm khiên |
| [Cạn](A-02/v02/empty.png) | 273,132,707,990 | 627,627 | Vết nứt chéo, xám |
| [Phản công](A-02/v02/riposte.png) | 255,233,742,750 | 626,608 | Kiếm chéo tại sự kiện phản công |

## Cách phối và kiểm thử

- Thử chiều cao phần đặc của lõi 18–24 px ở HUD hoặc khi so ảnh. Quầng có đường kính khoảng 1,15 lần chiều cao lõi, độ đục 20–35%. Bỏ quầng nếu hai quả liền nhau dính hoặc che vòng nguy hiểm. Không xoay nhanh viên đá khi bật giảm chuyển động.
- Vết nứt bung ra từ điểm trúng. Lấy một nhịp sáng duy nhất, giảm dần trong khoảng 180 ms để thử. Không phát khi đòn hụt. Đặt dưới lớp cảnh báo. Thời gian này là đề xuất hình ảnh, không đổi thời gian sát thương.
- Căn chiều cao thân khiên thường, chuẩn và cạn bằng nhau, bỏ qua tia ngoài. Với chiều cao hiển thị 40 px, hệ số lần lượt là 40/895, 40/872, 40/990. Không kéo méo. Phản công là tín hiệu riêng, không thay kết quả đỡ. Thử thêm 24, 32 và 48 px trên nền đá và tuyết.
- Đã kiểm kích thước, kênh alpha, đường dẫn và quan sát ở độ phân giải nguồn. Chưa duyệt kích thước nhỏ, nhịp trong game hay hiệu năng. Còn thiếu đuôi, mảnh tách rời, cung sàn 120° và tình huống hụt. Xem [mẫu 01](README.md).
