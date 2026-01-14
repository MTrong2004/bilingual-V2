// Script kiểm tra trạng thái hệ thống
const { MongoClient } = require('mongodb');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Load .env.local
const envLocalPath = path.join(__dirname, '.env.local');
if (fs.existsSync(envLocalPath)) {
  const envContent = fs.readFileSync(envLocalPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      if (key && valueParts.length > 0) {
        const value = valueParts.join('=').trim();
        process.env[key.trim()] = value;
      }
    }
  });
}

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const API_URL = process.env.VITE_API_URL || 'http://localhost:3001';
const DB_NAME = 'bilingualflow';

console.log('🔍 KIỂM TRA TRẠNG THÁI HỆ THỐNG\n');
console.log('═'.repeat(60));

let allChecksPassed = true;

// 1. Kiểm tra file .env.local
console.log('\n📋 1. Kiểm tra cấu hình...');
if (fs.existsSync(envLocalPath)) {
  console.log('   ✅ File .env.local tồn tại');
  const envContent = fs.readFileSync(envLocalPath, 'utf8');
  if (envContent.includes('MONGODB_URI')) {
    console.log('   ✅ MONGODB_URI đã được cấu hình');
  } else {
    console.log('   ❌ MONGODB_URI chưa được cấu hình');
    allChecksPassed = false;
  }
} else {
  console.log('   ❌ File .env.local không tồn tại');
  console.log('   💡 Chạy: npm run setup-env');
  allChecksPassed = false;
}

// 2. Kiểm tra MongoDB Connection
console.log('\n🗄️  2. Kiểm tra MongoDB Atlas...');
async function checkMongoDB() {
  let client = null;
  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(DB_NAME);
    
    // Test ping
    await db.admin().ping();
    console.log('   ✅ Kết nối MongoDB thành công');
    
    // Đếm collections
    const collections = await db.listCollections().toArray();
    console.log(`   📊 Collections: ${collections.length}`);
    
    // Đếm documents
    let totalDocs = 0;
    for (const col of collections) {
      const count = await db.collection(col.name).countDocuments();
      totalDocs += count;
      if (count > 0) {
        console.log(`      - ${col.name}: ${count} documents`);
      }
    }
    if (totalDocs === 0) {
      console.log('   ℹ️  Chưa có dữ liệu (sẽ tự tạo khi có user/video)');
    }
    
    await client.close();
    return true;
  } catch (error) {
    console.log('   ❌ Lỗi kết nối MongoDB:', error.message);
    console.log('   💡 Kiểm tra:');
    console.log('      - MongoDB Atlas → Network Access → Add IP Address');
    console.log('      - Password trong .env.local đúng chưa');
    await client?.close();
    return false;
  }
}

// 3. Kiểm tra Backend API
console.log('\n🌐 3. Kiểm tra Backend API...');
function checkBackendAPI() {
  return new Promise((resolve) => {
    const url = new URL(API_URL);
    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: '/tts?text=test&lang=vi-VN',
      method: 'GET',
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      if (res.statusCode === 200 || res.statusCode === 400) {
        console.log('   ✅ Backend API đang chạy');
        console.log(`   📍 URL: ${API_URL}`);
        resolve(true);
      } else {
        console.log(`   ⚠️  Backend trả về status: ${res.statusCode}`);
        resolve(false);
      }
    });

    req.on('error', (error) => {
      console.log('   ❌ Backend API không phản hồi');
      console.log(`   💡 Chạy: npm run dev:server (hoặc npm run dev)`);
      console.log(`   💡 Hoặc kiểm tra server có đang chạy trên ${API_URL}`);
      resolve(false);
    });

    req.on('timeout', () => {
      req.destroy();
      console.log('   ❌ Backend API timeout');
      console.log(`   💡 Chạy: npm run dev:server`);
      resolve(false);
    });

    req.end();
  });
}

// 4. Kiểm tra Frontend Build
console.log('\n⚛️  4. Kiểm tra Frontend...');
function checkFrontend() {
  const distPath = path.join(__dirname, 'dist');
  const indexHtml = path.join(distPath, 'index.html');
  
  if (fs.existsSync(distPath) && fs.existsSync(indexHtml)) {
    console.log('   ✅ Frontend đã được build');
    console.log('   📁 Thư mục: dist/');
  } else {
    console.log('   ⚠️  Frontend chưa được build');
    console.log('   💡 Chạy: npm run build');
  }
}

// 5. Kiểm tra Dependencies
console.log('\n📦 5. Kiểm tra Dependencies...');
function checkDependencies() {
  const nodeModulesPath = path.join(__dirname, 'node_modules');
  const packageJsonPath = path.join(__dirname, 'package.json');
  
  if (fs.existsSync(nodeModulesPath)) {
    console.log('   ✅ node_modules tồn tại');
    
    // Kiểm tra một số package quan trọng
    const criticalPackages = ['mongodb', 'express', 'react'];
    let missingPackages = [];
    
    criticalPackages.forEach(pkg => {
      const pkgPath = path.join(nodeModulesPath, pkg);
      if (!fs.existsSync(pkgPath)) {
        missingPackages.push(pkg);
      }
    });
    
    if (missingPackages.length === 0) {
      console.log('   ✅ Các package quan trọng đã được cài đặt');
    } else {
      console.log(`   ❌ Thiếu packages: ${missingPackages.join(', ')}`);
      console.log('   💡 Chạy: npm install');
      return false;
    }
  } else {
    console.log('   ❌ node_modules không tồn tại');
    console.log('   💡 Chạy: npm install');
    return false;
  }
  return true;
}

// 6. Kiểm tra Google OAuth Config
console.log('\n🔐 6. Kiểm tra Google OAuth...');
function checkGoogleOAuth() {
  const appTsxPath = path.join(__dirname, 'App.tsx');
  if (fs.existsSync(appTsxPath)) {
    const content = fs.readFileSync(appTsxPath, 'utf8');
    const hasClientId = content.includes('GOOGLE_CLIENT_ID') && 
                       !content.includes('GOOGLE_CLIENT_ID = ""');
    if (hasClientId) {
      console.log('   ✅ Google OAuth Client ID đã được cấu hình');
    } else {
      console.log('   ⚠️  Google OAuth Client ID chưa được cấu hình');
      console.log('   💡 Cập nhật GOOGLE_CLIENT_ID trong App.tsx');
    }
  }
}

// Chạy tất cả các kiểm tra
async function runAllChecks() {
  checkFrontend();
  const depsOk = checkDependencies();
  checkGoogleOAuth();
  
  const mongoOk = await checkMongoDB();
  const apiOk = await checkBackendAPI();
  
  console.log('\n' + '═'.repeat(60));
  console.log('\n📊 TÓM TẮT:\n');
  
  if (depsOk && mongoOk && apiOk) {
    console.log('✅ TẤT CẢ HỆ THỐNG ĐANG HOẠT ĐỘNG TỐT!');
    console.log('\n🚀 Bạn có thể:');
    console.log('   1. Chạy: npm run dev');
    console.log('   2. Mở: http://localhost:5173');
    console.log('   3. Đăng nhập Google và test upload video');
  } else {
    console.log('⚠️  MỘT SỐ THÀNH PHẦN CẦN ĐƯỢC KIỂM TRA');
    console.log('\n💡 Các bước tiếp theo:');
    if (!depsOk) {
      console.log('   - Chạy: npm install');
    }
    if (!mongoOk) {
      console.log('   - Kiểm tra MongoDB Atlas Network Access');
      console.log('   - Kiểm tra password trong .env.local');
    }
    if (!apiOk) {
      console.log('   - Chạy: npm run dev:server');
    }
  }
  
  console.log('\n' + '═'.repeat(60));
}

runAllChecks().catch(console.error);
