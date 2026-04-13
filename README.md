# Fabric Banking Demo

Ứng dụng demo fullstack cho đồ án Blockchain ngân hàng, gồm:
- **Frontend React + Vite**: Bank Dashboard và Customer App
- **Backend Express**: API CA / Query / Invoke / Customers / Transactions
- **Docker Compose**: chạy toàn bộ hệ thống bằng **1 lệnh**
- **Mock mode** mặc định để demo UI và luồng nghiệp vụ ngay

## 1) Chạy nhanh bằng Docker (khuyên dùng)

### Yêu cầu
- Cài **Docker Desktop**
- Bật Docker trước khi chạy

### Chạy toàn bộ hệ thống
```bash
docker compose up --build
```

### Truy cập
- **Giao diện chính**: `http://localhost:8080`
- **Backend API**: `http://localhost:4000`
- **Health check**: `http://localhost:4000/api/health`

### Dừng hệ thống
```bash
docker compose down
```

### Chạy nền
```bash
docker compose up --build -d
```

## 2) Chạy local không cần Docker

### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
Mở terminal khác:
```bash
cd frontend
npm install
npm run dev
```

### Truy cập
- Frontend local: `http://localhost:5173`
- Backend local: `http://localhost:4000`

## 3) Kiến trúc Docker

- `backend` container:
  - Node.js 20
  - chạy Express ở cổng `4000`
- `frontend` container:
  - build React bằng Vite
  - serve bằng **Nginx** ở cổng `8080`
  - proxy `/api` sang `backend:4000`

Điểm hay của cấu hình này là frontend trong Docker **không cần hardcode localhost:4000**.

## 4) Các API có sẵn

### Health
```http
GET /api/health
```

### Enroll CA
```http
POST /api/ca/enroll
Content-Type: application/json

{
  "enrollId": "bankadmin",
  "enrollSecret": "adminpw",
  "mspId": "BankMSP",
  "role": "admin",
  "affiliation": "bank.department1"
}
```

### Query chaincode
```http
POST /api/query
Content-Type: application/json

{
  "chaincode": "bankcc",
  "fn": "GetAllAccounts",
  "args": [],
  "identity": "admin"
}
```

### Invoke chaincode
```http
POST /api/invoke
Content-Type: application/json

{
  "chaincode": "bankcc",
  "fn": "TransferMoney",
  "args": ["KH0001", "KH0002", "500000"],
  "identity": "admin"
}
```

### Customers / Transactions
```http
GET /api/customers
GET /api/transactions
GET /api/customers/KH0001/history
```

## 5) Cấu trúc thư mục

```text
fabric-banking-demo/
├─ docker-compose.yml
├─ backend/
│  ├─ Dockerfile
│  ├─ server.js
│  ├─ routes/
│  ├─ services/
│  └─ wallet/
└─ frontend/
   ├─ Dockerfile
   ├─ nginx/default.conf
   ├─ src/
   └─ .env.example
```

## 6) Mock mode và tích hợp Fabric thật

Mặc định project đang chạy ở:
```env
MOCK_MODE=true
```

Nghĩa là:
- UI chạy thật
- API chạy thật
- Dữ liệu đang là mock để demo ổn định

Muốn nối **Hyperledger Fabric thật**, sửa trong:
- `backend/services/fabricService.js`

Bạn sẽ cần thêm:
- `fabric-network`
- `fabric-ca-client`
- `connection profile`
- `wallet identities`
- tên `channel`, `chaincode`

## 7) Lỗi thường gặp

### `Cannot GET /`
Bạn đang mở nhầm backend root. Mở đúng:
- Docker: `http://localhost:8080`
- Local dev: `http://localhost:5173`

### Frontend không gọi được API
Kiểm tra:
- Docker đã chạy chưa
- Port `8080` và `4000` có bị chiếm không
- Docker Desktop có đang bật không

### Cổng bị trùng
Đổi trong `docker-compose.yml`, ví dụ:
```yaml
ports:
  - "8081:80"
```

## 8) Demo nộp đồ án

Luồng demo đẹp nhất:
1. Chạy `docker compose up --build`
2. Mở `http://localhost:8080`
3. Vào tab **Ngân hàng**
4. Test **CA enroll**, **Query**, **Invoke**
5. Sang tab **Khách hàng**
6. Thực hiện **chuyển khoản** và xem lịch sử giao dịch

## 9) Gợi ý nâng cấp tiếp

- Đăng nhập theo vai trò Admin / Staff / Customer
- Lịch sử block / transaction viewer
- Sao kê PDF
- Thông báo realtime bằng Socket.IO
- Kết nối chaincode Hyperledger Fabric thật
