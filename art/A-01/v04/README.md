# A-01 · Tách dấu đóng băng khỏi cầu

[1, 3 và 5 cầu](counts.png) · [Trước, lúc và sau phá băng](shatter.png) · [Nhịp và lớp hiệu ứng](../../COMBAT.md)

Hai bảng 2172×724, ba khung mỗi bảng. ChatGPT dựng lại từ [ảnh sạch Low 844×390](https://github.com/quyenanh198/Vinh-han/blob/098ef72ba7a9bd5986d5dfb90e7cea3f22e31c7b/art/source/C-08/ice-shatter-with-boss-ring--844x390-low-clean.webp) trong bộ C-08 của Claude. Dùng để so độ rõ, không dùng làm bằng chứng sau tích hợp.

| Thành phần | Quyết định | Điều kiện thử |
|---|---|---|
| Quỹ đạo | [Lõi](../v02/core.png) có viền tối và không có bông tuyết. Khoảng trống quan trọng hơn quầng | Đếm riêng 1, 3, 5 khi tắt trail và bloom |
| Trước | [Dấu](../v03/mark.png) trên thân quái, giữ màu băng cục bộ | Dấu không bị tính thành cầu thứ sáu |
| Khi xác nhận | Thay dấu bằng [vết nứt](../v02/crack.png). Mảnh tỏa khỏi thân, không thành một vòng đánh khác | Low bỏ mảnh. Không dùng sáng toàn màn hình |
| Sau | Trả vật liệu thường khi hết trạng thái. Không để lại dấu cũ | Nếu mục tiêu vẫn đóng băng, theo trạng thái thật |

Ở 390×130 mỗi bảng vẫn đếm được cầu. Khung phá băng còn khuất một đoạn ranh dưới cầu trên phải và sau thân trùm. Khi ghép, ưu tiên nét nguy hiểm ở giao điểm, bỏ quầng trước khi giảm lõi. Không dịch vùng đánh. Năm cầu giữ cố định để cô lập thay đổi trên quái, không suy ra số cầu tiêu hao, quỹ đạo hay thời lượng từ tranh. Cần quay lại cùng camera có HUD và không HUD để đánh giá chuyển động.
