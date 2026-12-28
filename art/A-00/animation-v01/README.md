# Vĩnh Hàn · Animation theo tranh A-00

Mẫu chuẩn do chủ dự án xác nhận là **hàng màu** của [bảng 5 nhân vật](../v01/heroes.png). Hàng dưới dùng để đọc dáng. Khuôn mặt, mắt, tóc và trang phục lấy theo hàng trên. Không lấy GLB của #40–41 làm mẫu. ChatGPT dùng ImageGen để vẽ các tư thế theo tranh, căn chân, sắp xếp và xuất sprite. Một số chi tiết nhỏ thay đổi giữa các tư thế.

## Năm bảng WebP RGBA

[Băng](ice.webp) · [Lửa](fire.webp) · [Cung thủ](archer.webp) · [Chiến sĩ](warrior.webp) · [Đấu sĩ](brawler.webp).

Mỗi bảng rộng 1408, cao 2816, lưới 4 cột × 8 hàng. Ô 352×352, gốc trái trên. Đọc ngang rồi xuống hàng, đánh số từ 0. Neo (176,327) tính theo pixel trong ô, Y tăng xuống dưới. Giữ đúng tỷ lệ, alpha thường. Mỗi ô có ít nhất 4 px viền trong suốt. Không gồm bóng nền, ngoại cảnh hay chữ. Nhân vật nhìn chếch về phải.

| Clip | Chỉ số | Nhịp mẫu | Ghi chú |
|---|---|---|---|
| Cast | 0–15 | 12 hình/s | Một lần, sau đó về Idle. Bản chậm 8 hình/s |
| Run | 16–23 | 12 hình/s | Lặp khi di chuyển. Bóng và nền tách riêng |
| Idle | 24–27 | Lặp chuỗi 24,24,25,25,26,25,27,27,24,24,24,24 với mỗi nhịp 146 ms | Khung 26 chớp mắt |
| Hit | 28–31 | 8 hình/s | Phản ứng lùi, một lần rồi về Idle |

## Mốc phát hình

| Lớp | Khung gợi ý | Tín hiệu |
|---|---|---|
| Băng | 8 | Xòe tay, mảnh băng bật ra |
| Lửa | 9 | Lửa rời tay |
| Cung thủ | 8 | Buông dây |
| Chiến sĩ | 9 | Vệt kiếm chém xuống |
| Đấu sĩ | 7, 11 | Đấm thẳng rồi móc lên |

Các mốc là hình minh họa. Đòn thứ hai của Đấu sĩ không tự tạo sự kiện sát thương. Nếu cần khớp mốc 42% của game, đặt khung phát chính tại mốc đó, chia lại thời gian các khung trước và sau, giữ nguyên thời gian gameplay. Tránh hiển thị đúp hiệu ứng đã vẽ trong sprite.

Đã kiểm tra 160 ô có hình và viền alpha, dựng thử trên tuyết. Đây là bộ 2D một hướng, không thay thế mô hình 3D trên main. Chưa có kiểm thử trong game hoặc trên máy thật. Để bỏ bản này chỉ cần bỏ thư mục và liên kết bàn giao.
