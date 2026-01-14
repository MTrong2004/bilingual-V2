// Test MongoDB connection
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env.local
dotenv.config({ path: path.join(__dirname, '.env.local') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = 'bilingualflow';

console.log('🔍 Testing MongoDB Connection...');
console.log('📍 Connection String:', MONGODB_URI.replace(/:[^:@]+@/, ':****@')); // Hide password
console.log('📦 Database Name:', DB_NAME);
console.log('');

async function testConnection() {
  let client = null;
  try {
    console.log('⏳ Đang kết nối...');
    client = new MongoClient(MONGODB_URI);
    
    await client.connect();
    console.log('✅ Kết nối thành công!');
    
    const db = client.db(DB_NAME);
    const collections = await db.listCollections().toArray();
    console.log('📚 Collections hiện có:', collections.length > 0 ? collections.map(c => c.name).join(', ') : '(chưa có)');
    
    // Test write
    const testCollection = db.collection('test');
    await testCollection.insertOne({ test: true, timestamp: new Date() });
    console.log('✅ Test write thành công!');
    
    // Cleanup
    await testCollection.deleteOne({ test: true });
    console.log('✅ Test read/write hoàn tất!');
    
  } catch (error) {
    console.error('❌ Lỗi kết nối:', error.message);
    console.error('');
    console.error('🔧 Các nguyên nhân có thể:');
    console.error('   1. Password sai hoặc username sai');
    console.error('   2. Network Access chưa được cấu hình trong MongoDB Atlas');
    console.error('   3. Connection string sai format');
    console.error('   4. MongoDB Atlas cluster đang sleep (free tier)');
    console.error('');
    console.error('💡 Giải pháp:');
    console.error('   - Kiểm tra MongoDB Atlas → Network Access → Add IP Address');
    console.error('   - Kiểm tra password trong file .env.local');
    console.error('   - Thử connection string trong MongoDB Atlas → Connect → Connect your application');
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
      console.log('🔌 Đã đóng kết nối.');
    }
  }
}

testConnection();
