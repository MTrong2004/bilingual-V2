# Setup MongoDB Connection

## Bước 1: Lấy Password từ MongoDB Atlas

1. Vào https://cloud.mongodb.com
2. Đăng nhập vào account của bạn
3. Vào **Database Access** (bên trái)
4. Tìm user `trongbm2004_db_user`
5. Click **Edit** → Reset password nếu chưa biết
6. Copy password (lưu lại an toàn!)

## Bước 2: Tạo Database

1. Vào **Database** → **Browse Collections**
2. Nếu chưa có database, nó sẽ tự tạo khi bạn lưu data đầu tiên
3. Database name sẽ là: `bilingualflow`

## Bước 3: Cấu hình Connection String

### Option A: Tạo file `.env.local` (Recommended)

1. Copy file `.env.local.example` thành `.env.local`:
   ```bash
   cp .env.local.example .env.local
   ```

2. Mở `.env.local` và thay `<db_password>` bằng password thật:
   ```env
   MONGODB_URI=mongodb+srv://trongbm2004_db_user:YOUR_REAL_PASSWORD@cluster0.16emmtj.mongodb.net/bilingualflow?retryWrites=true&w=majority
   ```

### Option B: Set Environment Variable trực tiếp

**Windows PowerShell:**
```powershell
$env:MONGODB_URI="mongodb+srv://trongbm2004_db_user:YOUR_PASSWORD@cluster0.16emmtj.mongodb.net/bilingualflow?retryWrites=true&w=majority"
```

**Windows CMD:**
```cmd
set MONGODB_URI=mongodb+srv://trongbm2004_db_user:YOUR_PASSWORD@cluster0.16emmtj.mongodb.net/bilingualflow?retryWrites=true&w=majority
```

**Mac/Linux:**
```bash
export MONGODB_URI="mongodb+srv://trongbm2004_db_user:YOUR_PASSWORD@cluster0.16emmtj.mongodb.net/bilingualflow?retryWrites=true&w=majority"
```

## Bước 4: Kiểm tra Network Access

1. Vào MongoDB Atlas → **Network Access**
2. Đảm bảo có IP được phép:
   - **Development:** Thêm IP hiện tại của bạn (hoặc `0.0.0.0/0` để cho phép mọi IP)
   - **Production:** Thêm IP của Render/Railway server

## Bước 5: Test Connection

1. Start server:
   ```bash
   npm run dev
   ```

2. Kiểm tra console log:
   - ✅ `MongoDB connected` = Thành công!
   - ❌ `MongoDB connection error` = Kiểm tra lại password và network access

## Connection String Format

```
mongodb+srv://username:password@cluster.mongodb.net/database_name?options
```

**Của bạn:**
- Username: `trongbm2004_db_user`
- Password: `<db_password>` (cần thay thế)
- Cluster: `cluster0.16emmtj.mongodb.net`
- Database: `bilingualflow` (sẽ tự tạo khi có data đầu tiên)

## Troubleshooting

### Lỗi: "Authentication failed"
- Kiểm tra password đúng chưa
- Kiểm tra username đúng: `trongbm2004_db_user`

### Lỗi: "Network timeout"
- Kiểm tra Network Access trong MongoDB Atlas
- Thêm IP hiện tại vào whitelist

### Lỗi: "Database not found"
- Không sao! Database sẽ tự tạo khi bạn lưu data đầu tiên
- Hoặc tạo thủ công trong MongoDB Atlas

## Security Notes

⚠️ **QUAN TRỌNG:**
- ❌ KHÔNG commit file `.env.local` lên GitHub!
- ✅ File `.env.local` đã có trong `.gitignore`
- ✅ Chỉ dùng `.env.local.example` để chia sẻ template
