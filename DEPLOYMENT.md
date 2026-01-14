# Hướng dẫn Deploy với Database

## Kiến trúc Deploy

```
Frontend (GitHub Pages) → Backend API (Render/Railway) → MongoDB Atlas (Cloud Database)
```

## Giải pháp: Deploy tách biệt

### 1. Frontend → GitHub Pages (Static)
- ✅ Miễn phí
- ✅ Tự động deploy khi push code
- ❌ Không chạy được backend server

### 2. Backend → Render/Railway/Vercel (Node.js Server)
- ✅ Miễn phí (có giới hạn)
- ✅ Chạy được Express server
- ✅ Kết nối MongoDB Atlas

### 3. Database → MongoDB Atlas (Cloud)
- ✅ Miễn phí 512MB
- ✅ Không cần server riêng
- ✅ Kết nối từ mọi nơi

---

## Bước 1: Setup MongoDB Atlas

1. **Tạo tài khoản:** https://www.mongodb.com/cloud/atlas
2. **Tạo Cluster:** Chọn FREE tier (M0)
3. **Database Access:** Tạo user và password
4. **Network Access:** Cho phép từ mọi IP (0.0.0.0/0) hoặc IP của Render
5. **Lấy Connection String:**
   ```
   mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/bilingualflow?retryWrites=true&w=majority
   ```

---

## Bước 2: Deploy Backend lên Render

### Option A: Render (Recommended - Free tier tốt)

1. **Tạo tài khoản:** https://render.com
2. **New → Web Service**
3. **Connect GitHub repository**
4. **Cấu hình:**
   - **Name:** `bilingualflow-api`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.cjs`
   - **Environment Variables:**
     ```
     MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/bilingualflow
     PORT=10000
     NODE_ENV=production
     ```

5. **Deploy** → Lấy URL: `https://bilingualflow-api.onrender.com`

### Option B: Railway (Cũng tốt)

1. **Tạo tài khoản:** https://railway.app
2. **New Project → Deploy from GitHub**
3. **Chọn repository**
4. **Add Environment Variables:**
   ```
   MONGODB_URI=mongodb+srv://...
   PORT=3000
   ```
5. **Deploy** → Lấy URL

### Option C: Vercel (Serverless Functions)

Cần chuyển sang serverless functions (phức tạp hơn)

---

## Bước 3: Cấu hình Frontend

### Cập nhật `services/databaseService.ts`:

```typescript
// Thay đổi API_BASE_URL để trỏ đến backend đã deploy
const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://bilingualflow-api.onrender.com';
```

### Tạo file `.env.production`:

```env
VITE_API_URL=https://bilingualflow-api.onrender.com
```

### Cập nhật GitHub Actions workflow:

File `.github/workflows/deploy.yml` đã có sẵn, chỉ cần đảm bảo:
- Build frontend với `VITE_API_URL` từ environment variables
- Deploy `dist/` folder lên GitHub Pages

---

## Bước 4: Setup GitHub Secrets (Cho CI/CD)

1. **Vào GitHub Repo → Settings → Secrets and variables → Actions**
2. **Thêm secrets:**
   - `VITE_API_URL` = URL của backend (ví dụ: `https://bilingualflow-api.onrender.com`)

3. **Cập nhật `.github/workflows/deploy.yml`:**

```yaml
- name: Build
  env:
    VITE_API_URL: ${{ secrets.VITE_API_URL }}
  run: npm run build
```

---

## Bước 5: Cấu hình CORS

Backend đã có `app.use(cors())` nên sẽ cho phép mọi origin. Nếu muốn bảo mật hơn:

```javascript
// server.cjs
const allowedOrigins = [
  'https://yourusername.github.io',
  'http://localhost:5173'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  }
}));
```

---

## Bước 6: Test Deployment

1. **Test Backend:**
   ```bash
   curl https://your-backend-url.onrender.com/api/users
   ```

2. **Test Frontend:**
   - Mở GitHub Pages URL
   - Kiểm tra Network tab trong DevTools
   - Xem API calls có thành công không

---

## Troubleshooting

### Backend không kết nối được MongoDB
- Kiểm tra MongoDB Atlas Network Access đã cho phép IP của Render
- Kiểm tra connection string đúng format
- Xem logs trong Render dashboard

### Frontend không gọi được API
- Kiểm tra CORS settings
- Kiểm tra `VITE_API_URL` đã được set đúng
- Kiểm tra Network tab trong browser console

### GitHub Pages không load
- Kiểm tra `base` trong `vite.config.ts` phải là `/` hoặc `/repo-name/`
- Kiểm tra file `.nojekyll` có trong `dist/`
- Xem GitHub Pages settings

---

## Chi phí

- **GitHub Pages:** Miễn phí
- **Render Free Tier:** 
  - 750 giờ/tháng
  - Sleep sau 15 phút không dùng (wake up mất ~30s)
- **MongoDB Atlas:** 
  - Free tier: 512MB storage
  - Đủ cho hàng nghìn videos

---

## Alternative: Full-stack trên Vercel

Nếu muốn deploy cả frontend + backend trên Vercel:

1. **Tạo `api/` folder** với serverless functions
2. **Deploy cả frontend và API** trên Vercel
3. **Ưu điểm:** Không cần quản lý 2 services riêng
4. **Nhược điểm:** Cần refactor backend thành serverless functions

---

## Quick Start Commands

```bash
# Local development
npm install
npm run dev

# Build frontend
npm run build

# Test production build locally
npm run preview
```
