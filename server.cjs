const express = require('express');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const { MongoClient, ObjectId } = require('mongodb');
const fs = require('fs');
const path = require('path');

// Load .env.local if exists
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
  console.log('📝 Loaded .env.local');
}

const app = express();
const port = process.env.PORT || 3001; // Support Render PORT or default to 3001

app.use(cors());
app.use(express.json());

// --- MongoDB Connection ---
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = 'bilingualflow';
let db = null;

const connectDB = async () => {
  try {
    const client = new MongoClient(MONGODB_URI);
    await client.connect();
    db = client.db(DB_NAME);
    console.log('✅ MongoDB connected');
    
    // Create indexes
    await db.collection('videos').createIndex({ userId: 1 });
    await db.collection('videos').createIndex({ createdAt: -1 });
    await db.collection('users').createIndex({ id: 1 }, { unique: true });
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    // Continue without database (fallback mode)
  }
};

connectDB();

// Edge TTS Configuration
const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';

// Helper to generate Sec-MS-GEC token
const generateSecMsGec = () => {
    // Windows file time epoch is 1601-01-01. Unix is 1970-01-01. Difference is 11644473600 seconds.
    const ticks = Math.floor(Date.now() / 1000) + 11644473600;
    // Round down to nearest 5 minutes (300 seconds)
    const rounded = ticks - (ticks % 300);
    // 1 second = 10,000,000 ticks.
    const windowsTicks = rounded * 10000000; 
    
    // Create the string to hash: ticks + token
    const strToHash = `${windowsTicks}${TRUSTED_CLIENT_TOKEN}`;
    
    // Hash using SHA-256
    return crypto.createHash('sha256').update(strToHash).digest('hex').toUpperCase();
};

const getEdgeWssUrl = (requestId) => {
    const secMsGec = generateSecMsGec();
    const version = '1-143.0.3650.96'; 
    return `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}&Sec-MS-GEC=${secMsGec}&Sec-MS-GEC-Version=${version}&ConnectionId=${requestId}`;
};

// Voice Mapping
const VOICES = {
    'vi-VN': 'vi-VN-NamMinhNeural', // Default Vietnamese
    'vi-VN-Male': 'vi-VN-NamMinhNeural',
    'vi-VN-Female': 'vi-VN-HoaiMyNeural',
    'en-US': 'en-US-AriaNeural',
    'en-US-Male': 'en-US-GuyNeural',
    'en-US-Female': 'en-US-AriaNeural'
};

const createSSML = (text, voiceName, rate = '0%') => {
    return `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>
        <voice name='${voiceName}'>
            <prosody pitch='+0Hz' rate='${rate}' volume='+0%'>${text}</prosody>
        </voice>
    </speak>`;
};

const getEdgeAudio = async (text, voice) => {
    return new Promise((resolve, reject) => {
        const requestId = uuidv4().replace(/-/g, '');
        const wsUrl = getEdgeWssUrl(requestId);

        const ws = new WebSocket(wsUrl, {
            headers: {
                'Pragma': 'no-cache',
                'Cache-Control': 'no-cache',
                'Origin': 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0'
            }
        });

        const audioChunks = [];

        ws.on('open', () => {
            // 1. Send Config
            const configData = JSON.stringify({
                context: {
                    synthesis: {
                        audio: {
                            metadataoptions: { sentenceBoundaryEnabled: "false", wordBoundaryEnabled: "false" },
                            outputFormat: "audio-24khz-48kbitrate-mono-mp3"
                        }
                    }
                }
            });
            
            ws.send(`X-Timestamp:${new Date().toString()}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n${configData}`);

            // 2. Send SSML
            const ssml = createSSML(text, voice);
            ws.send(`X-RequestId:${requestId}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${new Date().toString()}\r\nPath:ssml\r\n\r\n${ssml}`);
        });

        ws.on('message', (data, isBinary) => {
            if (isBinary) {
                // Header length is 2 bytes (big endian)
                const headerLength = (data[0] << 8) | data[1];
                if (data.length > headerLength + 2) {
                    const audioData = data.slice(headerLength + 2);
                    audioChunks.push(audioData);
                }
            } else {
                const message = data.toString();
                if (message.includes('Path:turn.end')) {
                    ws.close();
                }
            }
        });

        ws.on('close', () => {
             const finalBuffer = Buffer.concat(audioChunks);
             resolve(finalBuffer);
        });

        ws.on('error', (err) => {
            reject(err);
        });
    });
};

// --- API: Users ---
app.post('/api/users', async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({ error: 'Database not available' });
    }

    const { id, email, name, picture } = req.body;
    if (!id || !email || !name) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const user = {
      id,
      email,
      name,
      picture: picture || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const result = await db.collection('users').findOneAndUpdate(
      { id },
      { 
        $set: { ...user, updatedAt: new Date().toISOString() },
        $setOnInsert: { createdAt: new Date().toISOString() }
      },
      { upsert: true, returnDocument: 'after' }
    );

    res.json(result.value);
  } catch (error) {
    console.error('User save error:', error);
    res.status(500).json({ error: 'Failed to save user' });
  }
});

// --- API: Get User Stats ---
app.get('/api/users/:userId/stats', async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({ error: 'Database not available' });
    }

    const { userId } = req.params;
    const videos = await db.collection('videos').find({ userId }).toArray();

    const stats = {
      totalVideos: videos.length,
      totalSubtitles: videos.reduce((sum, v) => sum + (v.data?.subtitles?.length || 0), 0),
      totalNotes: videos.reduce((sum, v) => sum + (v.data?.notes?.length || 0), 0),
      totalFlashcards: videos.reduce((sum, v) => sum + (v.data?.flashcards?.length || 0), 0),
    };

    res.json(stats);
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

// --- API: Videos ---
app.post('/api/videos', async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({ error: 'Database not available' });
    }

    const { userId, fileName, fileUrl, fileSize, title, data, durationSeconds, durationLabel } = req.body;
    if (!userId || !fileName || !title || !data) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const video = {
      userId,
      fileName,
      fileUrl: fileUrl || null,
      fileSize: fileSize || null,
      title,
      data,
      durationSeconds: typeof durationSeconds === 'number' ? durationSeconds : null,
      durationLabel: durationLabel || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const result = await db.collection('videos').insertOne(video);
    video.id = result.insertedId.toString();
    video._id = result.insertedId;

    res.json(video);
  } catch (error) {
    console.error('Video save error:', error);
    res.status(500).json({ error: 'Failed to save video' });
  }
});

app.get('/api/videos', async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({ error: 'Database not available' });
    }

    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const videos = await db.collection('videos')
      .find({ userId })
      .sort({ createdAt: -1 })
      .toArray();

    // Convert _id to id for frontend
    const formattedVideos = videos.map(v => ({
      ...v,
      id: v._id.toString(),
      _id: undefined,
    }));

    res.json(formattedVideos);
  } catch (error) {
    console.error('Videos fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
});

app.get('/api/videos/:videoId', async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({ error: 'Database not available' });
    }

    const { videoId } = req.params;
    const video = await db.collection('videos').findOne({ _id: new ObjectId(videoId) });

    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    res.json({
      ...video,
      id: video._id.toString(),
      _id: undefined,
    });
  } catch (error) {
    console.error('Video fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch video' });
  }
});

app.delete('/api/videos/:videoId', async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({ error: 'Database not available' });
    }

    const { videoId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const result = await db.collection('videos').deleteOne({
      _id: new ObjectId(videoId),
      userId, // Ensure user owns the video
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Video not found or unauthorized' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Video delete error:', error);
    res.status(500).json({ error: 'Failed to delete video' });
  }
});

// Update video progress/duration (for resume + duration correction)
app.patch('/api/videos/:videoId', async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({ error: 'Database not available' });
    }

    const { videoId } = req.params;
    const {
      userId,
      progressSeconds,
      durationSeconds,
      durationLabel,
      lastWatchedAt,
    } = req.body || {};

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const $set = { updatedAt: new Date().toISOString() };

    if (typeof progressSeconds === 'number') $set.progressSeconds = progressSeconds;
    if (typeof durationSeconds === 'number') $set.durationSeconds = durationSeconds;
    if (typeof durationLabel === 'string') $set.durationLabel = durationLabel;
    if (typeof lastWatchedAt === 'string') $set.lastWatchedAt = lastWatchedAt;
    if (typeof progressSeconds === 'number' && typeof durationSeconds === 'number' && durationSeconds > 0) {
      $set.completed = progressSeconds >= durationSeconds * 0.9;
    }

    const result = await db.collection('videos').findOneAndUpdate(
      { _id: new ObjectId(videoId), userId },
      { $set },
      { returnDocument: 'after' }
    );

    if (!result.value) {
      return res.status(404).json({ error: 'Video not found or unauthorized' });
    }

    res.json({ ...result.value, id: result.value._id.toString(), _id: undefined });
  } catch (error) {
    console.error('Video update error:', error);
    res.status(500).json({ error: 'Failed to update video' });
  }
});

// --- TTS Endpoint ---
app.get('/tts', async (req, res) => {
    try {
        const { text, lang } = req.query;
        if (!text) return res.status(400).send('Text is required');

        const voiceKey = lang || 'vi-VN';
        const voiceName = VOICES[voiceKey] || VOICES['vi-VN'];

        console.log(`TTS Request: ${text.substring(0, 20)}... [${voiceName}]`);

        const audioBuffer = await getEdgeAudio(text, voiceName);
        
        res.set({
            'Content-Type': 'audio/mpeg',
            'Content-Length': audioBuffer.length
        });
        
        res.send(audioBuffer);

    } catch (error) {
        console.error('TTS Error:', error);
        res.status(500).send('TTS Generation Failed');
    }
});

app.listen(port, () => {
    console.log(`🚀 Server running at http://localhost:${port}`);
    console.log(`📊 Database: ${db ? 'Connected' : 'Not connected (fallback mode)'}`);
});