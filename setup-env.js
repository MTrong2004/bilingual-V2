// Script để tự động tạo file .env.local
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envContent = `# MongoDB Connection String
MONGODB_URI=mongodb+srv://trongbm2004_db_user:trong1234@cluster0.16emmtj.mongodb.net/bilingualflow?retryWrites=true&w=majority

# API Base URL (cho frontend)
VITE_API_URL=http://localhost:3001

# Gemini API Key (optional - có thể set trong app settings)
GEMINI_API_KEY=
`;

const envPath = path.join(__dirname, '.env.local');

try {
  fs.writeFileSync(envPath, envContent, 'utf8');
  console.log('✅ Đã tạo file .env.local thành công!');
  console.log('📝 File location:', envPath);
  console.log('\n⚠️  LƯU Ý: File này chứa password, KHÔNG commit lên GitHub!');
  console.log('✅ File đã có trong .gitignore nên sẽ không bị commit.');
} catch (error) {
  console.error('❌ Lỗi khi tạo file:', error.message);
  process.exit(1);
}
