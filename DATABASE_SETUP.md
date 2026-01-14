# Database Setup Guide

## MongoDB Setup

### Option 1: Local MongoDB

1. **Download MongoDB Community Server:**
   - Windows: https://www.mongodb.com/try/download/community
   - Mac: `brew install mongodb-community`
   - Linux: Follow official docs

2. **Start MongoDB:**
   ```bash
   # Windows
   mongod

   # Mac/Linux
   brew services start mongodb-community
   # or
   sudo systemctl start mongod
   ```

3. **Verify Connection:**
   ```bash
   mongosh
   # Should connect to mongodb://localhost:27017
   ```

4. **Set Environment Variable:**
   ```env
   MONGODB_URI=mongodb://localhost:27017
   ```

### Option 2: MongoDB Atlas (Cloud - Recommended)

1. **Create Account:**
   - Go to https://www.mongodb.com/cloud/atlas
   - Sign up for free account

2. **Create Cluster:**
   - Click "Build a Database"
   - Choose FREE tier (M0)
   - Select cloud provider & region
   - Create cluster (takes ~5 minutes)

3. **Setup Database Access:**
   - Go to "Database Access"
   - Add new database user
   - Set username & password (save these!)
   - Set privileges: "Atlas admin" or "Read and write to any database"

4. **Setup Network Access:**
   - Go to "Network Access"
   - Click "Add IP Address"
   - For development: Click "Allow Access from Anywhere" (0.0.0.0/0)
   - For production: Add specific IPs

5. **Get Connection String:**
   - Go to "Database" → "Connect"
   - Choose "Connect your application"
   - Copy connection string
   - Replace `<password>` with your database user password
   - Example: `mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`

6. **Set Environment Variable:**
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/bilingualflow?retryWrites=true&w=majority
   ```

## Database Schema

### Collections:

#### `users`
```javascript
{
  id: String,           // Google OAuth user ID (sub)
  email: String,
  name: String,
  picture: String?,     // Optional profile picture URL
  createdAt: String,   // ISO timestamp
  updatedAt: String    // ISO timestamp
}
```

#### `videos`
```javascript
{
  userId: String,       // Reference to users.id
  fileName: String,
  fileUrl: String?,     // Optional video URL
  fileSize: Number?,    // Optional file size in bytes
  title: String,
  data: {
    subtitles: Array,
    notes: Array,
    flashcards: Array
  },
  createdAt: String,    // ISO timestamp
  updatedAt: String     // ISO timestamp
}
```

## Indexes

The following indexes are automatically created:

- `users.id` - Unique index
- `users.email` - Unique index
- `videos.userId` - For fast user queries
- `videos.createdAt` - For sorting by date

## Testing Database Connection

After starting the server, check console logs:
- ✅ `MongoDB connected` - Success
- ❌ `MongoDB connection error` - Check connection string

The app will work in "fallback mode" without database (using only IndexedDB cache).
