import { ProcessedData } from "../types";

// API Base URL - có thể override bằng environment variable
// Production: Set VITE_API_URL trong GitHub Secrets hoặc .env.production
// Development: Mặc định localhost:3001
const API_BASE_URL = import.meta.env.VITE_API_URL || 
                     import.meta.env.PROD ? 'https://your-backend-url.onrender.com' : 'http://localhost:3001';

export interface User {
  id: string;
  email: string;
  name: string;
  picture?: string;
  createdAt: string;
}

export interface VideoTranslation {
  id: string;
  userId: string;
  fileName: string;
  fileUrl?: string;
  fileSize?: number;
  title: string;
  data: ProcessedData;
  durationSeconds?: number | null;
  durationLabel?: string | null;
  progressSeconds?: number | null;
  lastWatchedAt?: string | null;
  completed?: boolean | null;
  createdAt: string;
  updatedAt: string;
}

export const getCurrentUserIdUnsafe = (): string | null => getCurrentUserId();

// --- Helper: Get current user ID from localStorage ---
const getCurrentUserId = (): string | null => {
  const userProfile = localStorage.getItem('user_profile');
  if (!userProfile) return null;
  try {
    const user = JSON.parse(userProfile);
    return user.sub || user.id || null; // Google OAuth uses 'sub' as user ID
  } catch {
    return null;
  }
};

// --- API: Save Video Translation ---
export const saveVideoTranslation = async (
  fileName: string,
  fileUrl: string | null,
  fileSize: number | null,
  title: string,
  data: ProcessedData,
  duration?: { seconds?: number | null, label?: string | null }
): Promise<VideoTranslation | null> => {
  const userId = getCurrentUserId();
  if (!userId) {
    console.warn("No user logged in, skipping database save");
    return null;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/videos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId,
        fileName,
        fileUrl,
        fileSize,
        title,
        data,
        durationSeconds: duration?.seconds ?? null,
        durationLabel: duration?.label ?? null,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to save video: ${response.statusText}`);
    }

    const result = await response.json();
    console.log("[Database] Video saved:", result.id);
    return result;
  } catch (error) {
    console.error("[Database] Failed to save video:", error);
    return null;
  }
};

// --- API: Get User's Videos ---
export const getUserVideos = async (): Promise<VideoTranslation[]> => {
  const userId = getCurrentUserId();
  if (!userId) {
    console.warn("No user logged in");
    return [];
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/videos?userId=${userId}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch videos: ${response.statusText}`);
    }

    const videos = await response.json();
    return videos;
  } catch (error) {
    console.error("[Database] Failed to fetch videos:", error);
    return [];
  }
};

// --- API: Get Video by ID ---
export const getVideoById = async (videoId: string): Promise<VideoTranslation | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/videos/${videoId}`);
    
    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`Failed to fetch video: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("[Database] Failed to fetch video:", error);
    return null;
  }
};

// --- API: Delete Video ---
export const deleteVideo = async (videoId: string): Promise<boolean> => {
  const userId = getCurrentUserId();
  if (!userId) return false;

  try {
    const response = await fetch(`${API_BASE_URL}/api/videos/${videoId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId }),
    });

    return response.ok;
  } catch (error) {
    console.error("[Database] Failed to delete video:", error);
    return false;
  }
};

// --- API: Create or Update User ---
export const saveUser = async (userData: {
  id: string;
  email: string;
  name: string;
  picture?: string;
}): Promise<User | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      throw new Error(`Failed to save user: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("[Database] Failed to save user:", error);
    return null;
  }
};

// --- API: Get User Stats ---
export const getUserStats = async (): Promise<{
  totalVideos: number;
  totalSubtitles: number;
  totalNotes: number;
  totalFlashcards: number;
} | null> => {
  const userId = getCurrentUserId();
  if (!userId) return null;

  try {
    const response = await fetch(`${API_BASE_URL}/api/users/${userId}/stats`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch stats: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("[Database] Failed to fetch stats:", error);
    return null;
  }
};

export const updateVideoProgress = async (
  videoId: string,
  updates: {
    progressSeconds?: number;
    durationSeconds?: number;
    durationLabel?: string;
    lastWatchedAt?: string;
  }
): Promise<VideoTranslation | null> => {
  const userId = getCurrentUserId();
  if (!userId) return null;

  try {
    const response = await fetch(`${API_BASE_URL}/api/videos/${videoId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, ...updates }),
    });

    if (!response.ok) {
      throw new Error(`Failed to update video: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("[Database] Failed to update video:", error);
    return null;
  }
};
