# Phân tích dữ liệu và dự đoán giá bất động sản tại Việt Nam

Đồ án phân tích dữ liệu tin đăng bất động sản từ tháng 6 đến tháng 12 năm 2025. Quy trình khảo sát 1.000.000 tin gốc, giữ lại 921.421 tin sau làm sạch, tạo 12 biểu đồ và so sánh bốn mô hình hồi quy trên cùng 151.701 tin tháng 12/2025.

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

Mở `index.html` cùng thư mục `assets/`, rồi chọn **5. Ước tính ngân sách**. Công cụ chia TP.HCM cũ thành năm cụm, đồng thời có các cụm riêng cho Bình Dương cũ, Bà Rịa – Vũng Tàu cũ (đất liền) và Côn Đảo. Danh mục địa bàn đối chiếu dùng tên có trong dữ liệu. Phường Sài Gòn dùng mẫu Bến Nghé cũ vì dữ liệu thiếu tọa độ để tách phần Đa Kao và Nguyễn Thái Bình thuộc phường mới.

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
