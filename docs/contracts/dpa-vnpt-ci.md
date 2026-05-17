# HỢP ĐỒNG XỬ LÝ DỮ LIỆU CÁ NHÂN
## (Data Processing Agreement – DPA)
### Tuân thủ Nghị định 13/2023/NĐ-CP về Bảo vệ Dữ liệu Cá nhân

**Mã số:** DPA-ZMQ-VNPT-CI-2026
**Ngày hiệu lực:** 15/06/2026

---

## CÁC BÊN THAM GIA

**Bên Kiểm soát Dữ liệu (Data Controller – Bên A):**

- Tên tổ chức: **Tập đoàn Bưu chính Viễn thông Việt Nam – Chi nhánh Quảng Ninh (VNPT Quảng Ninh)**
- Địa chỉ: **[⚠️ CẦN XÁC NHẬN: Địa chỉ chính thức VNPT Quảng Ninh]**
- Mã số thuế: **[⚠️ CẦN XÁC NHẬN: MST VNPT Quảng Ninh]**
- Đại diện: **[⚠️ CẦN XÁC NHẬN: Họ tên]** – **[⚠️ Chức vụ]**
- Vai trò theo Nghị định 13/2023: **Bên Kiểm soát Dữ liệu cá nhân** (Điều 2, khoản 7)

**Bên Xử lý Dữ liệu (Data Processor – Bên B):**

- Tên tổ chức: **Công ty Cổ phần An toàn thông tin VNPT (VNPT Cyber Immunity)**
- Địa chỉ: **[⚠️ CẦN XÁC NHẬN: Địa chỉ chính thức VNPT Cyber Immunity]**
- Mã số thuế: **[⚠️ CẦN XÁC NHẬN: MST VNPT Cyber Immunity]**
- Đại diện: **[⚠️ CẦN XÁC NHẬN: Họ tên]** – **[⚠️ Chức vụ]**
- Vai trò theo Nghị định 13/2023: **Bên Xử lý Dữ liệu cá nhân** (Điều 2, khoản 8)

> **Lưu ý (VNPT Group Framework):** Xác nhận với pháp lý VNPT Group về DPA framework hiện có. Nếu tồn tại, Hợp đồng này sẽ được lập dưới dạng **Phụ lục (Addendum)** bổ sung vào DPA cấp Tập đoàn.

---

## ĐIỀU 1. MỤC ĐÍCH VÀ CĂN CỨ PHÁP LÝ

1.1. Hợp đồng này được ký kết để tuân thủ **Nghị định 13/2023/NĐ-CP ngày 17/4/2023 của Chính phủ về Bảo vệ Dữ liệu Cá nhân** và quy định việc Bên B xử lý dữ liệu cá nhân thay mặt cho Bên A trong phạm vi kiểm toán bảo mật thông tin hệ thống ZaloMuseum-QN.

1.2. Căn cứ pháp lý cho việc xử lý dữ liệu: **Điều 17 Nghị định 13/2023** — Xử lý dữ liệu cá nhân vì lợi ích hợp pháp của Bên Kiểm soát dữ liệu (thực hiện nghĩa vụ kiểm toán bảo mật theo quy định pháp luật về an toàn thông tin).

---

## ĐIỀU 2. PHẠM VI XỬ LÝ DỮ LIỆU CÁ NHÂN

### 2.1. Loại dữ liệu cá nhân được xử lý

| Loại dữ liệu | Phân loại theo NĐ 13/2023 | Mô tả cụ thể |
|---|---|---|
| Định danh người dùng | Dữ liệu cá nhân cơ bản (Điều 2.1) | Zalo User ID (mã hóa), tên hiển thị ẩn danh hóa |
| Nhật ký hoạt động | Dữ liệu cá nhân cơ bản | Access logs, session logs (IP đã được mã hóa/ẩn danh hóa) |
| Dữ liệu tương tác | Dữ liệu cá nhân cơ bản | Lịch sử tham quan, điểm tham quan đã chọn |
| Dữ liệu kỹ thuật | Dữ liệu cá nhân cơ bản | User agent, device type (không định danh trực tiếp) |

> **Lưu ý quan trọng:** Bên B **không được phép** truy cập vào dữ liệu nhạy cảm theo Điều 2 khoản 3 Nghị định 13/2023. Staging environment phải được cấu hình để loại bỏ hoặc ẩn danh hóa các dữ liệu này trước khi cấp quyền truy cập.

### 2.2. Mục đích xử lý

Dữ liệu cá nhân chỉ được xử lý cho các mục đích sau:
- Thực hiện kiểm tra bảo mật, đánh giá lỗ hổng (vulnerability assessment) và kiểm thử xâm nhập (penetration testing) trên hệ thống ZaloMuseum-QN;
- Xác minh tính toàn vẹn và bảo mật của các cơ chế xử lý dữ liệu cá nhân hiện có;
- Lập báo cáo kiểm toán bảo mật cho Bên A.

### 2.3. Thời gian lưu trữ

- Trong thời gian kiểm toán: tối đa **30 (ba mươi) ngày làm việc** kể từ ngày được cấp quyền truy cập staging environment;
- Sau kiểm toán: Bên B phải xóa toàn bộ dữ liệu cá nhân trong vòng **5 ngày làm việc** sau khi bàn giao báo cáo cuối cùng.

---

## ĐIỀU 3. NGHĨA VỤ CỦA BÊN XỬ LÝ DỮ LIỆU (BÊN B)

Theo Điều 38 và Điều 39 Nghị định 13/2023, Bên B cam kết:

### 3.1. Nghĩa vụ xử lý hợp pháp
- Chỉ xử lý dữ liệu cá nhân theo đúng mục đích và phạm vi được quy định tại Điều 2;
- Không xử lý dữ liệu cá nhân vượt quá phạm vi cần thiết cho kiểm toán bảo mật;
- Không sử dụng dữ liệu cá nhân cho mục đích thương mại, nghiên cứu, hoặc bất kỳ mục đích nào khác ngoài kiểm toán.

### 3.2. Biện pháp bảo vệ kỹ thuật và tổ chức
- Áp dụng mã hóa cho mọi bản sao dữ liệu cá nhân được lưu trữ trong quá trình kiểm toán;
- Hạn chế quyền truy cập dữ liệu cá nhân chỉ cho nhân sự có trách nhiệm trực tiếp;
- Lập và lưu giữ nhật ký (audit log) về mọi hoạt động truy cập và xử lý dữ liệu cá nhân;
- Không lưu trữ dữ liệu cá nhân trên thiết bị cá nhân không được mã hóa.

### 3.3. Thông báo vi phạm dữ liệu
Theo **Điều 23 Nghị định 13/2023**, Bên B phải:
- Thông báo cho Bên A **trong vòng 24 giờ** kể từ khi phát hiện sự cố bảo mật liên quan đến dữ liệu cá nhân;
- Cung cấp thông tin đầy đủ về: tính chất sự cố, loại dữ liệu bị ảnh hưởng, số lượng ước tính chủ thể dữ liệu bị ảnh hưởng, biện pháp khắc phục đã và sẽ thực hiện;
- Bên A có trách nhiệm thông báo cho Bộ Công an (A05) **trong vòng 72 giờ** theo quy định.

### 3.4. Sử dụng bên thứ ba (Sub-processor)
- Bên B **không được chuyển giao** việc xử lý dữ liệu cá nhân cho bên thứ ba mà không có sự đồng ý bằng văn bản của Bên A;
- Nếu được phép, Bên B phải đảm bảo bên thứ ba tuân thủ các nghĩa vụ tương đương.

### 3.5. Hỗ trợ thực hiện quyền của chủ thể dữ liệu
Theo **Điều 9 Nghị định 13/2023**, Bên B phải hỗ trợ Bên A trong việc đáp ứng quyền của chủ thể dữ liệu, bao gồm: quyền truy cập, quyền xóa, quyền hạn chế xử lý, quyền phản đối xử lý.

---

## ĐIỀU 4. NGHĨA VỤ CỦA BÊN KIỂM SOÁT DỮ LIỆU (BÊN A)

4.1. Bên A đảm bảo việc cung cấp dữ liệu cá nhân cho Bên B có căn cứ pháp lý hợp lệ theo Nghị định 13/2023.

4.2. Bên A chịu trách nhiệm ẩn danh hóa (anonymize) hoặc giả danh hóa (pseudonymize) dữ liệu cá nhân nhạy cảm trước khi cấp quyền truy cập cho Bên B vào staging environment.

4.3. Bên A cung cấp cho Bên B đầy đủ thông tin cần thiết để Bên B thực hiện các nghĩa vụ theo Nghị định 13/2023.

---

## ĐIỀU 5. CHUYỂN DỮ LIỆU RA NƯỚC NGOÀI

5.1. Theo **Điều 25 Nghị định 13/2023**, dữ liệu cá nhân của công dân Việt Nam **không được chuyển ra nước ngoài** mà không có sự chấp thuận của Bộ Công an.

5.2. Bên B cam kết không lưu trữ hoặc xử lý dữ liệu cá nhân trên các hệ thống đặt ngoài lãnh thổ Việt Nam.

---

## ĐIỀU 6. XÓA DỮ LIỆU VÀ KIỂM TOÁN SAU HỢP ĐỒNG

6.1. Sau khi kết thúc hợp đồng kiểm toán, Bên B phải:
- Xóa vĩnh viễn toàn bộ dữ liệu cá nhân khỏi tất cả hệ thống và thiết bị lưu trữ;
- Cung cấp **Chứng nhận Xóa Dữ liệu** (Certificate of Destruction/Deletion) cho Bên A trong vòng 5 ngày làm việc.

6.2. Bên A có quyền yêu cầu kiểm toán độc lập về việc tuân thủ nghĩa vụ xóa dữ liệu của Bên B, với chi phí do Bên A chi trả.

---

## ĐIỀU 7. TRÁCH NHIỆM VÀ BỒI THƯỜNG

7.1. Bên B chịu trách nhiệm bồi thường thiệt hại phát sinh do vi phạm nghĩa vụ xử lý dữ liệu theo Hợp đồng này hoặc Nghị định 13/2023.

7.2. Theo **Điều 35 và Điều 36 Nghị định 13/2023**, vi phạm quy định bảo vệ dữ liệu cá nhân có thể bị xử phạt hành chính hoặc truy cứu trách nhiệm hình sự.

---

## ĐIỀU 8. THỜI HẠN HỢP ĐỒNG

8.1. Hợp đồng này có hiệu lực kể từ ngày ký và chấm dứt khi Bên B hoàn thành việc xóa dữ liệu và cung cấp Chứng nhận Xóa Dữ liệu theo Điều 6.

8.2. Các nghĩa vụ về bảo mật và bảo vệ dữ liệu tiếp tục có hiệu lực sau khi Hợp đồng chấm dứt trong thời hạn pháp luật quy định.

---

## ĐIỀU 9. LUẬT ĐIỀU CHỈNH

Hợp đồng này được điều chỉnh bởi pháp luật Việt Nam, đặc biệt là:
- Nghị định 13/2023/NĐ-CP về Bảo vệ Dữ liệu Cá nhân;
- Luật An toàn thông tin mạng số 86/2015/QH13;
- Luật An ninh mạng số 24/2018/QH14;
- Bộ luật Dân sự 2015.

---

## PHỤ LỤC A: DANH SÁCH NHÂN SỰ ĐƯỢC PHÊ DUYỆT (BÊN B)

| Họ tên | Chức danh | Phạm vi truy cập |
|---|---|---|
| [⚠️ Tên 1] | [⚠️ Chức danh] | [⚠️ Mô tả] |
| [⚠️ Tên 2] | [⚠️ Chức danh] | [⚠️ Mô tả] |

*Danh sách này phải được Bên A phê duyệt bằng văn bản trước khi cấp quyền truy cập.*

---

## PHỤ LỤC B: BIỆN PHÁP BẢO VỆ KỸ THUẬT TỐI THIỂU

Bên B cam kết áp dụng tối thiểu các biện pháp sau:
- [ ] Mã hóa thiết bị lưu trữ (AES-256 hoặc tương đương)
- [ ] VPN được mã hóa khi truy cập staging environment
- [ ] Xác thực đa yếu tố (MFA) cho tất cả tài khoản kiểm toán
- [ ] Ghi nhật ký toàn bộ hoạt động truy cập
- [ ] Báo cáo hàng tuần về các hoạt động xử lý dữ liệu cá nhân

---

## CHỮ KÝ

| **BÊN A – Bên Kiểm soát Dữ liệu** | **BÊN B – Bên Xử lý Dữ liệu** |
|---|---|
| VNPT Quảng Ninh | VNPT Cyber Immunity |
| Ký tên: _________________ | Ký tên: _________________ |
| Họ tên: _________________ | Họ tên: _________________ |
| Chức vụ: ________________ | Chức vụ: ________________ |
| Ngày: ___________________ | Ngày: ___________________ |
| Đóng dấu | Đóng dấu |

---

*Hợp đồng này được lập thành 02 (hai) bản có giá trị pháp lý như nhau, mỗi bên giữ 01 (một) bản.*

---

**[TRẠNG THÁI: CHỜ XÁC NHẬN CHI TIẾT PHÁP LÝ]**
Các trường đánh dấu ⚠️ cần được VNPT Quảng Ninh xác nhận trước khi phát hành.
Lưu ý: Xác nhận với pháp lý VNPT Group về DPA framework cấp Tập đoàn trước khi ký.