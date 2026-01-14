# Quick Start - MongoDB Setup

## Bạn đã có MongoDB Atlas connection string! 🎉

Connection string của bạn:
```
mongodb+srv://trongbm2004_db_user:<db_password>@cluster0.16emmtj.mongodb.net/?appName=Cluster0
```

## Các bước setup:

### 1. Lấy Password từ MongoDB Atlas

1. Vào https://cloud.mongodb.com và đăng nhập
2. Vào **Database Access** (menu bên trái)
3. Tìm user `trongbm2004_db_user`
4. Click **Edit** → Nếu chưa có password, click **Edit Password** để tạo mới
5. Copy password (lưu lại an toàn!)

### 2. Tạo file `.env.local`

Tạo file `.env.local` trong thư mục root của project với nội dung:

```env
MONGODB_URI=mongodb+srv://trongbm2004_db_user:YOUR_PASSWORD_HERE@cluster0.16emmtj.mongodb.net/bilingualflow?retryWrites=true&w=majority
VITE_API_URL=http://localhost:3001
```

**Lưu ý:** 
- Thay `YOUR_PASSWORD_HERE` bằng password thật của bạn
- Thêm `/bilingualflow` vào cuối connection string (trước `?`) để chỉ định database name

### 3. Kiểm tra Network Access

1. Vào MongoDB Atlas → **Network Access**
2. Click **Add IP Address**
3. Chọn **Allow Access from Anywhere** (0.0.0.0/0) để test
   - Hoặc thêm IP cụ thể của bạn cho bảo mật hơn

### 4. Test Connection

Chạy server:
```bash
npm run dev
```

Kiểm tra console log:
- ✅ `✅ MongoDB connected` = Thành công!
- ❌ `❌ MongoDB connection error` = Kiểm tra lại password và network access

## Connection String đã chỉnh sửa:

```
mongodb+srv://trongbm2004_db_user:YOUR_PASSWORD@cluster0.16emmtj.mongodb.net/bilingualflow?retryWrites=true&w=majority
```

**Thay đổi:**
- Thêm `/bilingualflow` (database name)
- Thêm `?retryWrites=true&w=majority` (options cho MongoDB)

## Troubleshooting

### ❌ "Authentication failed"
- Kiểm tra password đúng chưa (không có ký tự đặc biệt cần encode)
- Kiểm tra username: `trongbm2004_db_user`

### ❌ "Network timeout" hoặc "Connection refused"
- Vào MongoDB Atlas → Network Access
- Thêm IP hiện tại của bạn (hoặc 0.0.0.0/0 để cho phép tất cả)

### ❌ "Database not found"
- Không sao! Database `bilingualflow` sẽ tự động tạo khi bạn lưu data đầu tiên
- Hoặc tạo thủ công trong MongoDB Atlas → Browse Collections

## Security ⚠️

- ✅ File `.env.local` đã có trong `.gitignore` → Không commit lên GitHub
- ❌ KHÔNG chia sẻ password trong code hoặc public
- ✅ Chỉ dùng `.env.local` cho local development

## Sau khi setup xong:

1. Start server: `npm run dev`
2. Mở browser: http://localhost:5173
3. Đăng nhập bằng Google
4. Upload video → Data sẽ được lưu vào MongoDB Atlas!
