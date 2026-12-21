# Phân tích dữ liệu và dự đoán giá bất động sản tại Việt Nam

Đồ án phân tích dữ liệu tin đăng bất động sản từ tháng 6 đến tháng 12 năm 2025. Quy trình khảo sát 1.000.000 tin gốc, giữ lại 921.421 tin sau làm sạch, tạo 12 biểu đồ và so sánh bốn mô hình hồi quy trên cùng 151.701 tin tháng 12/2025.

## Điều hướng Dashboard

Chạy `python -m http.server 8776 --bind 127.0.0.1` tại thư mục chứa `index.html` và `assets`, sau đó mở [Dashboard](http://127.0.0.1:8776/index.html). Trang mặc định mở **Tìm nơi mua**. Có thể sao chép địa chỉ sau khi chọn tab hoặc mục con. Dùng phím ←, →, Home, End khi đang ở thanh tab. Trên điện thoại, vuốt ngang thanh tab để xem các mục còn lại.

| Tab | Phần cuối địa chỉ |
| --- | --- |
| TP.HCM chuyên sâu | `#tphcm-chuyen-sau` |
| Tìm nơi mua | `#tim-noi-mua` |
| Ước tính ngân sách | `#uoc-tinh-ngan-sach` |
| Xu hướng và cơ hội | `#xu-huong` mở Xếp hạng tăng trưởng, `#xu-huong/on-dinh-hay-giat-cuc` mở Ổn định hay giật cục, `#xu-huong/duoi-kip` mở Đuổi kịp, `#xu-huong/chi-so-co-hoi` mở Chỉ số cơ hội |
| So sánh thành phố | `#so-sanh-thanh-pho` mở Khám phá cả nước, `#so-sanh-thanh-pho/so-sanh-3-thanh-pho` mở So sánh 3 thành phố |
| Phương pháp và dữ liệu | `#phuong-phap-va-du-lieu` mở Làm sạch dữ liệu, `#phuong-phap-va-du-lieu/mo-hinh-toan-quoc` mở Mô hình toàn quốc |

Điều hướng nằm trong `assets/xh-nav.js` và `assets/xh-nav.css`. Liên kết cũ được chuyển sang địa chỉ tương ứng. Việc thay điều hướng không cần tạo lại dữ liệu.

### Xếp hạng tăng trưởng

Mở **Xu hướng và cơ hội** và chọn loại hình, tháng hoặc tuần, rồi chọn khoảng xếp hạng. Bấm tên địa bàn để xem từng trung vị (triệu đồng/m²) và cỡ mẫu. Bảng và biểu đồ cùng xếp giảm dần theo mức thay đổi chưa làm tròn. Khi bằng nhau, ưu tiên tổng số tin lớn hơn rồi đến tên địa bàn.

- Dùng bộ lọc bán của `build_hcm.source`, bỏ shophouse. Trong toàn bộ thời gian, chỉ giữ lần đăng đầu cho mỗi tổ hợp `adkey`, địa bàn, loại, diện tích và giá. Tin đổi giá hoặc đổi nội dung vẫn có thể lặp. Tập 01/06–30/12/2025 còn 203.474 tin. Tệp tìm mua dùng quy tắc riêng và được giữ nguyên.
- Lấy trung vị của giá rao chia diện tích theo từng kỳ. Khi gộp loại hình, tính trực tiếp trên các tin. Chỉ giữ địa bàn có ít nhất 30 tin **mỗi kỳ trong toàn chuỗi**, kể cả khi xếp theo ba tháng gần nhất. Tháng 12 chỉ có đến 30/12. Chế độ tuần lấy các tuần trọn vẹn thứ Hai đến Chủ nhật, 02/06–28/12/2025.
- Tăng trưởng = (trung vị cuối / trung vị đầu − 1) × 100%. Toàn kỳ so tháng 12 với tháng 6. Ba tháng gần nhất so tháng 12 với tháng 10. Ba tháng trước so tháng 9 với tháng 7. Theo tuần, so tuần cuối với tuần đầu nằm trọn trong từng khoảng. n là tổng tin thuộc khoảng được ghi. Mức thay đổi có thể chịu ảnh hưởng của cơ cấu tin.
- Gia tốc = tăng trưởng ba tháng gần nhất trừ tăng trưởng ba tháng trước. Quy ước hiển thị trên +2 điểm phần trăm là **Bứt tốc**, dưới −2 là **Đang nguội**, còn lại là **Ổn định**. Đây là ngưỡng mô tả. Giá giảm chậm lại vẫn có thể được gắn nhãn Bứt tốc. Không suy diễn giá giao dịch hoặc giá tương lai.

Khi có dữ liệu mới, chạy một trong hai lệnh dưới đây từ thư mục dự án với Python có DuckDB. Cần Parquet tương thích với notebook 01 hoặc bản địa phương có `published_date` và `adkey`. Kiểm tra nguồn đã đủ các tháng cần phân tích và phạm vi ngày trước khi công bố. Lệnh chỉ tạo lại `assets/xh-growth-data.js`. Tải lại trang để xem dữ liệu mới.

```powershell
python scripts/build_xh_growth.py ../work/tinix_hcm.parquet
python scripts/build_xh_growth.py data/listings_clean.parquet
```

### Ổn định hay giật cục

Mở [Ổn định hay giật cục](http://127.0.0.1:8776/index.html#xu-huong/on-dinh-hay-giat-cuc). Mục này dùng chung loại hình, kỳ và dữ liệu đã lọc của Xếp hạng tăng trưởng. Chạy lại `scripts/build_xh_growth.py` như trên khi có dữ liệu mới. Không cần tạo thêm tệp dữ liệu.

- Với từng khu, chỉ số Iₜ = 100 × trung vị đơn giá kỳ t / trung vị kỳ đầu. Hồi quy ln(Iₜ) = a + bt + eₜ trên các tháng hoặc tuần có thứ tự t = 0, 1, … Độ dốc b đo xu hướng trên toàn chuỗi. Thanh ngang biểu diễn (exp(b) − 1) × 100% mỗi kỳ, khác với mức thay đổi giữa hai đầu chuỗi ở mục xếp hạng. Vạch đứt ứng với trung vị của b.
- Độ bất định s = 100 × độ lệch chuẩn tổng thể của eₜ. Hai ngưỡng là trung vị của b và của s trên các khu đủ mẫu. A có b trên ngưỡng và s không vượt ngưỡng. B vượt cả hai. C chỉ vượt ngưỡng s. Các khu còn lại được đếm riêng. Không vẽ nhóm ít hơn hai khu.
- Đường đậm lấy trung vị chỉ số các khu từng kỳ, mỗi khu một trọng số như nhau. Đường đứt là hồi quy log trên chuỗi này. Độ bất định nhóm là trung vị s. n nhóm là tổng số tin, n ở con trỏ là tổng trong kỳ được chọn. Ba biểu đồ cùng trục Y, chuyển đồng thời sang logarit khi tỷ lệ lớn nhất / nhỏ nhất từ 3 lần để các đường dễ đọc. Tắt đường từng khu để tập trung vào trung vị.
- Nhãn nhóm có tính tương đối. Độ dốc trên trung vị vẫn có thể âm. Chỉ có 7 điểm tháng hoặc 30 tuần đầy đủ trong dữ liệu hiện tại, cơ cấu tin và bộ lọc có thể làm kết quả thay đổi. Phân tích lịch sử giá rao, không dự báo hay đánh giá khả năng sinh lời.

### Đuổi kịp

Mở [Đuổi kịp](http://127.0.0.1:8776/index.html#xu-huong/duoi-kip). Chọn A làm khu tham chiếu và B làm khu so sánh. Mặc định A là Thủ Đức (TP.HCM cũ) và B là Dĩ An (Bình Dương). Nút ở giữa đổi chỗ hai khu. Rê chuột, chạm biểu đồ hoặc dùng phím ←, →, Home, End để xem cùng một kỳ. Mở bảng dưới biểu đồ để xem đủ số liệu.

- Giá A và B là trung vị đơn giá rao theo triệu đồng/m². Tỷ lệ = 100 × giá B / giá A. Mốc 100% biểu thị bằng giá. Tính bằng số liệu chưa làm tròn. Từng điểm có số tin riêng cho A và B.
- Chênh lệch tuyệt đối = |giá B − giá A|. Khoảng cách tương đối so với A bằng khoảng cách từ tỷ lệ đến 100%. So kỳ cuối với kỳ đầu, nếu gần 100% hơn thì khoảng cách thu hẹp, nếu xa hơn thì nới rộng. Kết luận ghi nhận khi hai khu đổi thứ tự giá trong chuỗi. Đổi khu tham chiếu sẽ thay đổi tỷ lệ.
- Chỉ hiển thị khu có ít nhất 30 tin trong mọi kỳ và không cho chọn trùng. Nếu bộ lọc làm một khu thiếu mẫu, biểu đồ tạm ẩn đến khi có cặp hợp lệ. Khi quay lại bộ lọc đủ mẫu, cặp đã chọn được khôi phục nếu chưa chọn khu khác.
- Cả ba mục dùng chung dữ liệu đã khử trùng từ `scripts/build_xh_growth.py`. Tạo lại dữ liệu theo hướng dẫn Xếp hạng tăng trưởng khi có Parquet mới. Kết quả mô tả giá rao quá khứ, bị ảnh hưởng bởi cơ cấu tin và không dự báo thời điểm hai khu bằng giá.

### Chỉ số cơ hội

Mở [Chỉ số cơ hội](http://127.0.0.1:8776/index.html#xu-huong/chi-so-co-hoi). Chọn loại hình, tháng hoặc tuần, chọn mục đích rồi kéo thanh trọng số. Chọn tên khu để xem điểm thành phần, số tin, các khu giáp ranh và các mục cảnh báo. Tắt một tiêu chí bằng cách đặt trọng số về 0. Nếu mọi trọng số đều bằng 0, bảng không xếp hạng.

| Tiêu chí | Mua để ở | Đầu tư | Dữ liệu và cách tính |
| --- | ---: | ---: | --- |
| Động lực giá | 15 | 40 | Tăng trưởng trung vị đơn giá ba tháng cuối như mục Xếp hạng |
| Giá so với lân cận | 30 | 30 | 100 × (1 − trung vị đơn giá khu / trung vị của các trung vị đơn giá khu chung đoạn ranh giới), kỳ cuối và cùng bộ lọc |
| Mật độ tiện ích | 35 | 15 | Tổng trường, chợ, UBND, cơ sở y tế trên mỗi km² theo địa giới cũ. Gộp điểm trùng nhóm và tên chuẩn hóa cách dưới 120 m |
| Chỉ báo ngập | 20 | 15 | Tỷ lệ tin trùng đường cảnh báo trong số tin có tên đường cùng khu. Cần ít nhất 30 tin có tên đường và một tin khớp danh mục. Tỷ lệ thấp được điểm cao hơn |
| Thanh khoản | 15 nếu có CSV | 30 nếu có CSV | 100 × số tài sản bán được trong 90 ngày / số tài sản rao đã theo dõi đủ 90 ngày |

Bốn tiêu chí đầu dùng thứ hạng phần trăm tính riêng theo các khu có dữ liệu hợp lệ của tiêu chí đó. Cần ít nhất hai khu. Với m khu có dữ liệu, điểm = 100 × (số khu có giá trị thấp hơn + 0,5 × số khu khác bằng nhau) / (m − 1). Chỉ báo ngập dùng 100 trừ điểm này. Không tự gán điểm trung tính khi thiếu dữ liệu. Thanh khoản dùng trực tiếp tỷ lệ bán, không dùng số lượng tin thay thế.

Điểm tổng = tổng (điểm × trọng số) / tổng trọng số đang bật. Các bộ trọng số là lựa chọn thiết kế, không hiệu chỉnh theo lợi nhuận. Chỉ xếp khu có đủ dữ liệu của **mọi** tiêu chí đang bật. So sánh trong cùng bộ lọc. Số tin và giá đều dùng bộ đã khử trùng của Xếp hạng. Ranh giới chung có thể đi qua sông. Mật độ OSM không đo khoảng cách tới từng căn. Trùng tên đường không xác định đúng đoạn ngập hay xác suất ngập. Danh mục chọn lọc và độ phủ tiện ích không đồng đều, được cập nhật năm 2026 sau kỳ giá 2025. Chỉ dùng để sàng lọc dữ liệu lịch sử.

**Bổ sung thanh khoản.** Tải mẫu trong mục Thanh khoản theo bộ lọc. Giữ nguyên `district,kind,from,to` và điền `offered,sold90` là số nguyên, 0 ≤ sold90 ≤ offered và offered ≥ 30. Chỉ dùng kết quả bán được xác minh cho cùng nhóm tài sản, cùng thời gian. Để trống cả hai cột nếu thiếu. CSV UTF-8 dùng dấu phẩy hoặc chấm phẩy. Chỉ lưu trong bộ nhớ trang theo bộ lọc, xóa khi tải lại. Dữ liệu tự nhập chưa được Dashboard xác minh.

**Tạo lại dữ liệu.** Dùng Python 3.12 với DuckDB, Shapely 2.1+ và PyProj. Tạo lại `xh-growth-data.js` trước bằng cùng tệp Parquet. Đặt tệp [GeoJSON gốc](https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/VNM/ADM2/geoBoundaries-VNM-ADM2.geojson) ngoài thư mục web. Bản đã dùng nằm trong `../Kiem-thu-BDS-Buoc-2-Muc-4/`. Nếu tệp ranh giới thay đổi, đối chiếu lại tên và mã địa bàn trước khi đổi SHA-256 trong script. Khi thay đổi bộ giá, OSM hoặc danh mục ngập, chạy lại trình dựng điểm bằng cùng nguồn. Không tạo lại dữ liệu Tìm nơi mua.

```powershell
python scripts/build_xh_growth.py ../work/tinix_hcm.parquet
python scripts/build_xh_opportunity.py ../work/tinix_hcm.parquet ../Kiem-thu-BDS-Buoc-2-Muc-4/geoBoundaries-VNM-ADM2.geojson
```

**Nguồn và biến đổi.** [geoBoundaries gbOpen VNM ADM2 2020](https://www.geoboundaries.org/api/current/gbOpen/VNM/ADM2/), OCHA ROAP và Government of Viet Nam, mã VNM-ADM2-81297802, [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). [Runfola và cộng sự, 2020](https://doi.org/10.1371/journal.pone.0231866). Dùng EPSG:32648, tính diện tích và ranh giới chung có chiều dài dương trong 38 địa bàn. Đã gộp [Quận 2, Quận 9 và Thủ Đức](https://tphcm.chinhphu.vn/thanh-pho-thu-duc-co-chu-tich-41-tuoi-10120986.htm), [Long Điền và Đất Đỏ](https://xaydungchinhsach.chinhphu.vn/trao-quyet-dinh-thanh-lap-dang-bo-huyen-long-dat-chi-dinh-bi-thu-huyen-uy-119241230151523797.htm), đối chiếu [Tân Thành với Phú Mỹ](https://datafiles.chinhphu.vn/cpp/files/vbpq/2018/04/492.signed.pdf). Đây là ranh giới lịch sử phục vụ phân tích, không phải bản đồ hành chính hiện hành. Chỉ mục tiện ích và số đếm phái sinh © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Đường cảnh báo và nguồn bài viết lấy từ `assets/flood.js`.

## Tìm nơi mua ở TP.HCM

Giải nén cả thư mục rồi mở `index.html` bằng Chrome hoặc Edge bản mới. Chọn **Tìm nơi mua**. Các tab TP.HCM có dữ liệu kèm theo. Biểu đồ toàn quốc dùng Chart.js từ CDN nên cần Internet, cũng như các liên kết bài báo và bản tin thời tiết.

- Để tìm nơi có đất từ 70 m² với 3 tỷ, chọn Đất và giữ phạm vi toàn TP.HCM mở rộng.
- Để biết mức diện tích từng được rao ở Củ Chi, chọn Củ Chi và để trống diện tích.
- Để xem căn hộ, chọn số phòng ngủ tối thiểu và diện tích. Chọn một dòng rồi bấm **Lọc riêng vị trí này** để đi từ quận/huyện đến dự án.
- Dự phòng là phần trăm trích ra từ tổng ngân sách trong tab tìm mua. Tab ước tính ngân sách lại cộng dự phòng vào giá ước tính.
- Thống kê mô tả tin rao tháng 6–12/2025, không xác minh bất động sản còn bán. Dữ liệu giá tham khảo từ [TiniX AI](https://huggingface.co/datasets/Phuscca/vietnam-real-estates) theo [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Đã làm sạch, gộp nội dung trùng trong tháng, bỏ văn bản tự do và lưu các tổ hợp thuộc tính cùng số tin. Đất chưa tách mục đích sử dụng.
- Bộ tìm mua có 205.965 tin sau khi bỏ shophouse và gộp tin trùng theo tháng. Tab phân tích có 213.928 tin trước hai bước này. Công cụ tính ngân sách cũ có 178.553 tin thuộc ba loại nhà.
- Biến động dùng trung vị đơn giá của cùng địa bàn cũ và loại hình, cùng yêu cầu số phòng nếu có, diện tích trong ±20% trung vị nhóm. Mỗi kỳ cần ít nhất 20 tin. Không dùng giới hạn giá trong bước này và không suy diễn lợi nhuận.
- Danh mục ngập trong `assets/flood.js` là trích lọc theo địa bàn, có ngày và đường dẫn ngay trên giao diện. Nguồn gồm [Phòng CSGT TP.HCM](https://csgt-congan.hochiminhcity.gov.vn/wps/portal/Home/trang-chu/noi-dung-chi-tiet/tin-tuc-hoat-dong/pc08-tuyentruyen122diemngapnuoc2026), Tuổi Trẻ, Thanh Niên và Người Lao Động. Kiểm tra [bản tin thiên tai TP.HCM](https://www.phongchonglutbaotphcm.gov.vn/user_vanban/controller/manager_page.php?action=content&id=94) trước khi khảo sát. Mỗi mục có thể gồm nhiều đường hoặc nhiều mốc. Cần cập nhật danh mục thủ công và kiểm tra thực địa. Không có dự báo từng căn.

### Định giá, tiện ích và tin khu vực

Trong **Tìm nơi mua**, chọn một dòng trong bảng và bấm **Định giá**. Giữ đúng địa bàn cũ, loại tài sản và diện tích khi đọc kết quả. Dữ liệu địa bàn và dữ liệu từng dự án có phạm vi khác nhau.

- **Giá tham chiếu** lấy trung vị đơn giá rao nhân với diện tích đã chọn. Dùng các bảng [nmquan.vn](https://nmquan.vn/data/bat-dong-san/gia-rao/tp-hcm) tổng hợp từ Nhà Tốt và muaban.net ở 36 địa bàn và 7 dự án. Không phải địa bàn nào cũng đủ từng loại hình. Dữ liệu tháng 11–12/2026 cố định trong `assets/asking-snapshot.js`. Ngày và đường dẫn gốc nằm ở từng mục. Cập nhật bằng cách thay đúng nhóm, ngày và các trường theo chú thích đầu tệp. Nguồn quá 60 ngày, dưới 20 tin đang đăng hoặc thiếu phân vị bị bỏ qua. Số tin đang đăng có thể lớn hơn số tin có giá. Ưu tiên dự án khớp tên, sau đó dùng địa bàn. Ưu tiên Nhà Tốt, tách riêng nguồn thứ hai để đối chiếu. Giá nhà ở gộp nhiều loại nhà. Chưa có chuỗi riêng cho biệt thự.
- **Giá người bán** là tùy chọn. So đơn giá với các phân vị 25%, 50% và 75% của từng nguồn. Khác biệt diện tích, pháp lý, mục đích sử dụng, phòng ngủ, đường và chất lượng căn ảnh hưởng tới so sánh. Khoảng giữa các tin rao không đo giá trị giao dịch hay xác suất bán được.
- **Kiểm tra trên tin cũ** lấy trung vị 09–11/2025 nhân diện tích từng tin 12/2025. Đánh giá tin cùng loại, diện tích trong ±15% và đủ số phòng tối thiểu. Thử thêm cách ưu tiên cùng dự án với căn hộ hoặc cùng phường, xã với loại khác. Từng nhóm cần 20 tin, ưu tiên diện tích tương tự, sau đó dùng nhóm cùng vị trí, nhóm tương tự cấp địa bàn hoặc toàn địa bàn. Hiển thị trung vị tỷ lệ sai lệch tuyệt đối và số tin sai lệch không quá 10%. Có thể trùng bất động sản được rao lại giữa các tháng. Không quy kết sai số này cho năm 2026.
- **Lịch sử giá rao** hiển thị số liệu từng tháng đã quan sát. Giữ riêng chỉ số toàn thành phố theo [REvalue tháng 11/2026](https://revalue.vn/bao-cao-thi-truong/2026-11) và giá theo địa bàn từ Tinix năm 2025.
- **Nhập chuỗi** tại địa điểm được chọn hoặc dùng CSV UTF-8, phân cách bằng dấu phẩy hoặc chấm phẩy. Tiêu đề `district,kind,month,median,count` lần lượt là tên địa bàn cũ như trong danh sách, loại hình (land, house, apartment hoặc villa), tháng YYYY-MM, đơn giá trung vị triệu đồng/m² và số tin hợp lệ. Dùng số không có dấu tách hàng nghìn. Mỗi nhóm có 12–120 tháng liên tục kết thúc trong hai tháng đã hoàn tất gần nhất, tối thiểu 20 tin/tháng với CSV. Chỉ dùng cùng nguồn và phân khúc. Chuỗi gõ tay chưa xác minh số tin. Thứ tự ưu tiên là chuỗi gõ tay, CSV cấp địa bàn rồi bảng có sẵn. CSV tồn tại trong bộ nhớ trang, chuỗi gõ tay mất khi đổi nhóm. Không tải tệp đi nơi khác.
- **Chờ mua** giả sử có đủ tiền mặt. Tính giá trị tương lai của khoản tiền giữ lại theo lợi suất hiệu dụng năm, trừ chi phí chờ ròng cuối mỗi tháng. Giá thực tế dưới ngưỡng thì chờ ít tốn hơn theo các giả định đã nhập. Người dùng tự nhập thời gian chờ. Ngưỡng hòa vốn chỉ thể hiện chi phí theo giả định.
- **Khu vực trong tầm tiền** dùng trung vị nhân diện tích và ngân sách sau dự phòng. Khi có CSV cho loại đã chọn chỉ xét các nhóm từ CSV. Xếp từ thấp đến cao theo tổng giá tham chiếu.
- **Tiện ích** tính khoảng cách theo đường chim bay từ điểm người dùng xác nhận tới trường (kể cả mầm non), chợ, UBND và cơ sở y tế có tên. Có thể tìm mốc, thử số nhà và đường nếu đã có trên bản đồ, hoặc dán tọa độ. Nếu dùng bản đồ nền, mở bằng HTTP và bấm **Mở bản đồ**, sau đó chọn điểm. Chỉ dùng tọa độ trung tâm địa bàn để định vị khung nhìn và sắp xếp mốc. Một đường có thể có nhiều điểm. Việc chọn điểm chỉ ảnh hưởng phần tiện ích và liên kết tìm tin theo mốc.
- **Tin khu vực** có các bài chọn lọc theo địa bàn cũ và liên kết tìm kiếm trong 180 ngày qua. Tin chọn lọc, nguồn giá và danh mục ngập cần cập nhật thủ công. Ghi nhận ngập chỉ hiện khi có tên đường khớp trong cùng địa bàn. Dữ liệu không đủ để kết luận an toàn tại từng địa chỉ.

### Bản đồ và giấy phép dữ liệu

Chỉ mục `assets/places-data.js` là cơ sở dữ liệu phái sinh © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), phát hành theo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Lấy từ [Geofabrik Việt Nam](https://download.geofabrik.de/asia/vietnam.html) theo khung bao rộng hơn TP.HCM, gồm cả vùng lân cận. Giữ các điểm và đường có nhãn phù hợp, bỏ quan hệ đa giác phức tạp. Dùng tâm khung bao cho các cơ sở dạng vùng. Gộp cùng tên chuẩn hóa, cùng nhóm và cách dưới 120 m trong kết quả. Dữ liệu cộng đồng có thể thiếu, trùng hoặc dùng tên cũ. Không tính cự ly đường bộ hay chỉ tiêu tuyển sinh.

Tra cứu nội bộ hoạt động ngoại tuyến. Bản đồ nền tải Leaflet và các ô bản đồ OpenStreetMap khi bấm mở. Liên kết tin tức mở trang ngoài khi bấm. Để tạo lại chỉ mục, tải bản PBF Việt Nam, thay đường dẫn và ngày dữ liệu tương ứng. Có thể thay bằng tệp XML gzip của [BBBike Saigon](https://download.bbbike.org/osm/bbbike/Saigon/) nếu chỉ cần phần trung tâm.

```powershell
python scripts/build_places.py vietnam-261215.osm.pbf 2026-12-15
node scripts/test_outlook.js
node scripts/test_decision.js
```

### Tạo lại dữ liệu địa phương

Sau khi chạy notebook 01, dùng DuckDB 2.0.1 trong môi trường Python của đồ án. Dùng Node.js 22 cho kiểm thử.

```powershell
python scripts/build_budget_data.py
python scripts/build_hcm.py
python scripts/build_buyer.py
node scripts/test_buyer.js
```

Các tệp dữ liệu tích hợp đã được tạo sẵn. Không cần chạy lại để dùng dashboard. Hai tháng cuối được kiểm định với tập học chỉ gồm các tháng trước đó. Mỗi cụm cần ít nhất 30 dự đoán, độ phủ 90% và sai số trung vị tối đa 25%, không cao hơn mô hình cơ sở. Ngưỡng toàn thành phố là 20%. Đây là tiêu chí thử nghiệm để cân nhắc mở rộng.

## Nội dung

| Tệp | Nội dung |
| --- | --- |
| [`01_lam_sach_du_lieu.ipynb`](01_lam_sach_du_lieu.ipynb) | Khảo sát dữ liệu gốc, làm sạch và xuất Parquet sạch |
| [`02_phan_tich_kham_pha_du_lieu.ipynb`](02_phan_tich_kham_pha_du_lieu.ipynb) | Phân tích khám phá với 12 biểu đồ và nhận xét |
| [`03_du_doan_gia_bat_dong_san.ipynb`](03_du_doan_gia_bat_dong_san.ipynb) | Huấn luyện và đánh giá Linear Regression, Decision Tree, Random Forest và XGBoost |
| [`index.html`](index.html) | Dashboard báo cáo và công cụ ước tính ngân sách mua nhà tại TP.HCM |
| [`bang_kiem_tra_ban_dau.xlsx`](bang_kiem_tra_ban_dau.xlsx) | Kiểm tra độ phủ, dữ liệu thiếu và dữ liệu trùng |
| [`bao_cao_lam_sach.xlsx`](bao_cao_lam_sach.xlsx) | Số dòng trước và sau từng quy tắc làm sạch |
| [`bang_diem_mo_hinh.xlsx`](bang_diem_mo_hinh.xlsx) | MAE, RMSE, R², cách chia tập và cấu hình mô hình |
| [`Bao_cao_do_an_phan_tich_du_lieu_BDS.docx`](Bao_cao_do_an_phan_tich_du_lieu_BDS.docx) | Báo cáo hoàn chỉnh, có hướng dẫn chạy chi tiết ở Phụ lục A |

## Ước tính ngân sách mua nhà tại TP.HCM

Mở `index.html` cùng thư mục `assets/`, rồi chọn **Ước tính ngân sách**. Công cụ chia TP.HCM cũ thành năm cụm, đồng thời có các cụm riêng cho Bình Dương cũ, Bà Rịa – Vũng Tàu cũ (đất liền) và Côn Đảo. Danh mục địa bàn đối chiếu dùng tên có trong dữ liệu. Phường Sài Gòn dùng mẫu Bến Nghé cũ vì dữ liệu thiếu tọa độ để tách phần Đa Kao và Nguyễn Thái Bình thuộc phường mới.

Khoảng giá dùng phân vị 25% và 75% của giá rao mỗi m² trong nhóm tin cùng loại nhà, dải diện tích và địa bàn. Công cụ dùng thêm số phòng ngủ và số tầng nhà khi nhóm có ít nhất 20 tin. Ngân sách gồm khoảng giá rao ước tính cộng tỷ lệ dự phòng người dùng nhập. Kết quả dựa trên tin rao năm 2025. Sau khi chạy notebook 01, có thể tạo lại thống kê bằng lệnh dưới đây.

```powershell
python scripts/build_budget_data.py
```

## Chuẩn bị môi trường

Dùng Python 3.12 bản 64 bit. Chạy các lệnh dưới đây trong PowerShell để tải nhánh và mở JupyterLab từ thư mục đồ án.

```powershell
git clone --branch lcthanhh --single-branch https://github.com/lcthanh97/Phan-Tich-Du-Lieu.git
Set-Location Phan-Tich-Du-Lieu
python -m venv .venv
$projectPython = '.\.venv\Scripts\python.exe'
& $projectPython -m pip install jupyterlab ipykernel
& $projectPython -m pip install duckdb==2.0.1 numpy==2.3.5 pandas==3.0.1 openpyxl==3.1.5
& $projectPython -m pip install matplotlib==3.11.2 scipy==1.18.1
& $projectPython -m pip install scikit-learn==1.9.1 xgboost==3.4.1
& $projectPython -m ipykernel install --sys-prefix --name ptdl --display-name 'Python 3 (PTDL)'
& $projectPython -m jupyterlab
```

## Dữ liệu và thứ tự chạy

Dữ liệu gốc lấy từ [Tinix Vietnam Real Estate Listings 2025 trên Hugging Face](https://huggingface.co/datasets/Phuscca/vietnam-real-estates). Các tệp Parquet được lưu cục bộ trong `data/`. Khi chạy lần đầu, notebook 01 tự tải các phần còn thiếu (`0000.parquet` đến `0004.parquet`) nếu có kết nối mạng. Nếu đã tải dữ liệu, đặt năm tệp vào `data/` trước khi chạy.

Chọn kernel **Python 3 (PTDL)** trong JupyterLab và dùng **Restart Kernel and Run All** cho từng notebook theo thứ tự sau.

1. Chạy notebook **01** để cập nhật hai bảng kiểm tra và tạo `data/listings_clean.parquet`.
2. Chạy notebook **02** để tạo 12 biểu đồ, bảng so sánh trong cùng loại hình giữa Hà Nội, TP.HCM và Đà Nẵng, và các nhận xét.
3. Chạy notebook **03** để huấn luyện trên tháng 6–11 và kiểm thử tháng 12/2025. Notebook xuất `bang_diem_mo_hinh.xlsx` gồm điểm của bốn mô hình.

Các kết quả phản ánh giá ghi trên tin đăng trong bộ dữ liệu. Đóng các tệp Excel đang mở trước khi chạy lại các notebook có bước xuất bảng.
