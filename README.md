<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1_7dK9f6Ctx9vSDtBLHhQfAdJZigsx9nF

## Run Locally

**Prerequisites:**  
- Node.js
- MongoDB (local hoặc MongoDB Atlas)

### Setup Steps:

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Setup MongoDB:**
   
   **Option A: Local MongoDB**
   - Install MongoDB: https://www.mongodb.com/try/download/community
   - Start MongoDB service
   - Default connection: `mongodb://localhost:27017`

   **Option B: MongoDB Atlas (Cloud)**
   - Create free account: https://www.mongodb.com/cloud/atlas
   - Create cluster and get connection string
   - Example: `mongodb+srv://username:password@cluster.mongodb.net/dbname`

3. **Configure Environment Variables:**
   
   Create `.env` file in root directory:
   ```env
   MONGODB_URI=mongodb://localhost:27017
   VITE_API_URL=http://localhost:3001
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. **Setup Google OAuth:**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create OAuth 2.0 credentials
   - Add authorized JavaScript origins: `http://localhost:5173`
   - Copy Client ID and update `GOOGLE_CLIENT_ID` in `App.tsx` (line 19)

5. **Run the app:**
   ```bash
   npm run dev
   ```

   This will start:
   - Frontend (Vite): http://localhost:5173
   - Backend API: http://localhost:3001

### Features:

✅ **Google OAuth Login** - Đăng nhập bằng tài khoản Google  
✅ **Database Integration** - Lưu trữ video translations theo user  
✅ **User-specific Data** - Mỗi user có dữ liệu riêng  
✅ **Video Management** - Quản lý và xem lại các video đã dịch  
✅ **Local Cache** - IndexedDB cache cho offline access  

### API Endpoints:

- `POST /api/users` - Tạo/cập nhật user
- `GET /api/users/:userId/stats` - Lấy thống kê user
- `POST /api/videos` - Lưu video translation
- `GET /api/videos?userId=xxx` - Lấy danh sách videos của user
- `GET /api/videos/:videoId` - Lấy chi tiết video
- `DELETE /api/videos/:videoId` - Xóa video
