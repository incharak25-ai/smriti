import { defaultGameSessionsByPatient } from '../data/mockData';

const getApiBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL;
  if (envUrl) {
    // On macOS, localhost:5000 can hit Apple AirTunes on [::1]:5000 instead of IPv4 127.0.0.1:5000
    const normalized = envUrl.replace(/^http:\/\/localhost:5000/i, 'http://127.0.0.1:5000');
    return normalized.endsWith('/api') ? normalized : `${normalized.replace(/\/+$/, '')}/api`;
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const port = window.location.port;
    if ((host === 'localhost' || host === '127.0.0.1') && ['5173', '5174', '4173'].includes(port)) {
      return '/api';
    }
  }
  return 'http://127.0.0.1:5000/api';
};

const API_BASE_URL = getApiBaseUrl();

// Normalize network, timeout, and HTTP errors into clear user-facing diagnostics
export function normalizeApiError(err, fallbackMsg = 'Request failed. Please try again.') {
  const msg = err?.message || '';
  if (err?.name === 'AbortError' || /timeout/i.test(msg)) {
    return new Error('Request timed out while waiting for the Smriti backend server. Please try again.');
  }
  if (err?.name === 'TypeError' || /failed to fetch|networkerror|load failed|err_failed|econnrefused/i.test(msg)) {
    return new Error('Backend server is unavailable. Please ensure the Smriti backend is running on port 5000.');
  }
  return err instanceof Error ? err : new Error(msg || fallbackMsg);
}

export async function parseApiResponse(response, fallbackMsg = 'Request failed') {
  const contentType = response.headers.get('content-type') || '';
  let data = {};
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => ({}));
  } else {
    const rawText = await response.text().catch(() => '');
    data = rawText ? { error: rawText.slice(0, 200) } : {};
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(data.error || 'Authentication expired or required. Please sign in again.');
    }
    if (response.status === 403) {
      throw new Error(data.error || 'Access denied for this resource.');
    }
    if (response.status === 400) {
      throw new Error(data.error || 'Invalid request. Please check your input.');
    }
    if (response.status >= 500) {
      throw new Error(data.error || `Server error (${response.status}). Please try again.`);
    }
    throw new Error(data.error || `${fallbackMsg} (HTTP ${response.status})`);
  }
  return data;
}

// Helper for fast-aborting network requests with timeout
export async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: options.signal || controller.signal
    });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw normalizeApiError(error);
  }
}

// Helper for authorized headers (route-aware so Caregiver Preview doesn't override Patient tokens)
export function getAuthHeaders() {
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  const isOnCaregiverRoute = pathname.startsWith('/caregiver');
  const caregiverToken = localStorage.getItem('smriti_caregiver_token');
  const patientToken = localStorage.getItem('smriti_patient_token');
  const isCaregiverActive = localStorage.getItem('smriti_caregiver_auth') === 'true' && !!caregiverToken;

  let token = null;
  if (isOnCaregiverRoute) {
    token = caregiverToken;
  } else if (patientToken && !patientToken.startsWith('mock.jwt.')) {
    token = patientToken;
  } else if (isCaregiverActive && !patientToken) {
    token = caregiverToken;
  } else {
    token = patientToken || caregiverToken;
  }

  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

// 1. Caregiver Login (Email + Password)
export async function loginCaregiverApi(email, password) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/caregivers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    }, 8000);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Invalid email or password');
    return data;
  } catch (err) {
    console.error('Caregiver login API error:', err.message);
    throw err;
  }
}

// 1b. Caregiver Google Login (OAuth - New & Returning Users)
export async function loginCaregiverGoogleApi(credential) {
  try {
    const response = await fetch(`${API_BASE_URL}/caregivers/google-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to authenticate with Google');
    return data;
  } catch (err) {
    console.error('Caregiver Google OAuth API error:', err.message);
    throw err;
  }
}

// 1c. Set / Update Password for Caregiver (Feature 1)
export async function setCaregiverPasswordApi(password, email) {
  try {
    const response = await fetch(`${API_BASE_URL}/caregivers/set-password`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ password, email })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to set password');
    return data;
  } catch (err) {
    console.error('Set password API error:', err.message);
    throw err;
  }
}

// 1d. Update Caregiver Preferences (Notification Channels, etc.)
export async function updateCaregiverProfileApi(updateData) {
  try {
    const response = await fetch(`${API_BASE_URL}/caregivers/me`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(updateData)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to update preferences');
    return data;
  } catch (err) {
    console.error('Update caregiver preferences API error:', err.message);
    throw err;
  }
}

// 2. Caregiver Signup
export async function signupCaregiverApi(caregiverData) {
  try {
    const response = await fetch(`${API_BASE_URL}/caregivers/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(caregiverData)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to signup caregiver');
    return data;
  } catch (err) {
    console.error('Caregiver signup API error:', err.message);
    throw err;
  }
}

// 2b. Caregiver Forgot Password Reset Request
export async function requestCaregiverPasswordResetApi(email) {
  try {
    const response = await fetch(`${API_BASE_URL}/caregivers/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to send password reset instructions');
    return data;
  } catch (err) {
    console.error('Caregiver forgot password API error:', err.message);
    throw err;
  }
}

// 2c. Register Biometric for Caregiver
export async function registerCaregiverBiometricApi(credentialId) {
  try {
    const response = await fetch(`${API_BASE_URL}/caregivers/register-biometric`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ credentialId })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to register biometric credentials');
    return data;
  } catch (err) {
    console.error('Caregiver biometric registration API error:', err.message);
    throw err;
  }
}

// 2d. Caregiver Biometric Login
export async function loginCaregiverBiometricApi(credentialId, email) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/caregivers/biometric-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credentialId, email })
    }, 2500);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Biometric authentication failed');
    return data;
  } catch (err) {
    console.error('Caregiver biometric login API error:', err.message);
    throw err;
  }
}

// 3. Patient Login (Name/Age/PIN keypad)
export async function loginPatientApi(name, age, pin, phoneNumber) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/patients/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, age, pin, phoneNumber })
    }, 8000);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Patient login failed');
    return data;
  } catch (err) {
    console.error('Patient login API error:', err.message);
    throw err;
  }
}

// 3b. Patient Biometric Login (Feature 2)
export async function loginPatientBiometricApi(credentialId, patientId, name) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/patients/biometric-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credentialId, patientId, name })
    }, 2500);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Biometric authentication failed');
    return data;
  } catch (err) {
    console.error('Patient biometric login API error:', err.message);
    throw err;
  }
}

// 3c. Register Biometric for Patient (Feature 2)
export async function registerPatientBiometricApi(patientId, credentialId, publicKey) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/patients/${patientId}/register-biometric`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ credentialId, publicKey })
    }, 2500);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to register biometric');
    return data;
  } catch (err) {
    console.error('Register biometric API error:', err.message);
    throw err;
  }
}

// 4. Fetch Real Patients from MongoDB (Caregiver-Scoped with Batch Reminders)
export async function fetchRealPatients(includeReminders = true) {
  try {
    const url = `${API_BASE_URL}/patients${includeReminders ? '?batch=true&includeReminders=true' : ''}`;
    const response = await fetchWithTimeout(url, {
      headers: getAuthHeaders()
    }, 2500);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn('⚠️ Could not fetch real patients from backend:', err.message);
    return null;
  }
}

// 4b. Fetch Current Logged-In Patient (Patient-Scoped /me)
export async function fetchCurrentPatientApi() {
  try {
    const token = localStorage.getItem('smriti_patient_token');
    if (!token) return null;
    const response = await fetchWithTimeout(`${API_BASE_URL}/patients/me`, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    }, 2000);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn('⚠️ Could not fetch current patient profile:', err.message);
    return null;
  }
}

// 5. Create Real Patient in MongoDB
export async function createPatientApi(patientData) {
  try {
    const response = await fetch(`${API_BASE_URL}/patients`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(patientData)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to create patient');
    return data;
  } catch (err) {
    console.error('Create patient API error:', err.message);
    throw err;
  }
}

// 6. Update Real Patient in MongoDB
export async function updatePatientApi(patientId, updateData) {
  try {
    const response = await fetch(`${API_BASE_URL}/patients/${patientId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(updateData)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to update patient');
    return data;
  } catch (err) {
    console.error('Update patient API error:', err.message);
    throw err;
  }
}

// 6b. Delete Patient in MongoDB
export async function deletePatientApi(patientId) {
  try {
    const response = await fetch(`${API_BASE_URL}/patients/${patientId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to delete patient');
    return data;
  } catch (err) {
    console.error('Delete patient API error:', err.message);
    throw err;
  }
}

// 6c. Fetch Default or Public Patient Profile
export async function fetchDefaultPatientApi() {
  try {
    const response = await fetch(`${API_BASE_URL}/patients/public/default`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn('⚠️ Could not fetch default public patient:', err.message);
    return null;
  }
}

// 6d. Fetch Specific Public Patient Profile
export async function fetchPublicPatientApi(patientId = 'default') {
  try {
    const response = await fetch(`${API_BASE_URL}/patients/public/${patientId}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn(`⚠️ Could not fetch public patient ${patientId}:`, err.message);
    return null;
  }
}

// 7. Fetch Real Reminders for Patient
export async function fetchPatientReminders(patientId) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/patients/${patientId}/reminders`, {
      headers: getAuthHeaders()
    }, 2000);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn(`⚠️ Could not fetch real reminders for patient ${patientId}:`, err.message);
    return null;
  }
}

// 8. Toggle Reminder Completion in MongoDB
export async function toggleReminderStatus(reminderId, nextAcknowledged, patientId, reminderData = {}) {
  try {
    const payload = {
      acknowledged: nextAcknowledged,
      patientId: patientId || undefined,
      type: reminderData.type,
      title: reminderData.title,
      scheduledTime: reminderData.scheduledTime
    };

    const response = await fetchWithTimeout(`${API_BASE_URL}/reminders/${reminderId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    }, 2500);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn(`⚠️ Could not update reminder ${reminderId} in backend:`, err.message);
    throw err;
  }
}

// 8a-1. Create Single Reminder
export async function createReminderApi(patientId, reminderData) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/reminders`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ patientId, ...reminderData })
    }, 3000);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn(`⚠️ Could not create reminder in backend:`, err.message);
    throw err;
  }
}

// 8a-2. Create Batch Reminders / Apply Template
export async function createBatchRemindersApi(patientId, reminders, replaceExisting = true) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/reminders/batch`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ patientId, reminders, replaceExisting })
    }, 5000);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn(`⚠️ Could not batch create reminders in backend:`, err.message);
    throw err;
  }
}

// 8a-3. Edit/Update Reminder Full Details
export async function updateReminderApi(reminderId, reminderData) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/reminders/${reminderId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(reminderData)
    }, 3000);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn(`⚠️ Could not update reminder ${reminderId} in backend:`, err.message);
    throw err;
  }
}

// 8a-4. Delete Single Reminder
export async function deleteReminderApi(reminderId, patientId) {
  try {
    const query = patientId ? `?patientId=${patientId}` : '';
    const response = await fetchWithTimeout(`${API_BASE_URL}/reminders/${reminderId}${query}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    }, 3000);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn(`⚠️ Could not delete reminder ${reminderId} in backend:`, err.message);
    throw err;
  }
}

// 8a-5. Clear All Reminders for Patient
export async function clearPatientRemindersApi(patientId) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/reminders/patient/${patientId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    }, 3000);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn(`⚠️ Could not clear reminders for patient ${patientId}:`, err.message);
    throw err;
  }
}

// 8b. Fetch Memory Bank Photos from MongoDB
export async function fetchPatientPhotos(patientId) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/patients/${patientId}/photos`, {
      headers: getAuthHeaders()
    }, 2000);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn(`⚠️ Could not fetch photos for patient ${patientId}:`, err.message);
    return null;
  }
}

// 8c. Add Memory Bank Photo to MongoDB
export async function addPatientPhotoApi(patientId, photoData) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/patients/${patientId}/photos`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(photoData)
    }, 3000);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.error('Failed to add photo:', err.message);
    throw err;
  }
}

// 8d. Delete Memory Bank Photo from MongoDB
export async function deletePatientPhotoApi(patientId, photoId) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/patients/${patientId}/photos/${photoId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    }, 2500);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.error('Failed to delete photo:', err.message);
    throw err;
  }
}

// 8e. Fetch Game Sessions from MongoDB (GET /api/game-sessions/:patientId)
export async function fetchPatientGameSessions(patientId) {
  if (!patientId) return [];
  const cleanId = String(patientId?._id || patientId?.id || patientId);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3000);

  try {
    const response = await fetch(`${API_BASE_URL}/game-sessions/${cleanId}`, {
      headers: getAuthHeaders(),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data)) {
        return data;
      }
    }

    // Fallback to /api/patients/:id/games
    const fallbackRes = await fetchWithTimeout(`${API_BASE_URL}/patients/${cleanId}/games`, {
      headers: getAuthHeaders()
    }, 2000);
    if (fallbackRes.ok) {
      const fallbackData = await fallbackRes.json();
      if (Array.isArray(fallbackData)) {
        return fallbackData;
      }
    }

    // Offline / demo fallback ONLY for demo IDs
    const isDemoId = cleanId === 'pat-1' || cleanId === 'pat-2' || cleanId === '6a9e533f65c0817eb2016cc8' || cleanId === '6a9e533f65c0817eb2016cc9' || cleanId.toLowerCase().includes('ramesh') || cleanId.toLowerCase().includes('meera');
    if (isDemoId) {
      const key = cleanId.toLowerCase().includes('meera') || cleanId === 'pat-2' || cleanId === '6a9e533f65c0817eb2016cc9' ? 'pat-2' : 'pat-1';
      return defaultGameSessionsByPatient[key] || defaultGameSessionsByPatient['pat-1'] || [];
    }
    return [];
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn(`⚠️ Offline fallback for patient ${cleanId}:`, err.message);
    const isDemoId = cleanId === 'pat-1' || cleanId === 'pat-2' || cleanId === '6a9e533f65c0817eb2016cc8' || cleanId === '6a9e533f65c0817eb2016cc9' || cleanId.toLowerCase().includes('ramesh') || cleanId.toLowerCase().includes('meera');
    if (isDemoId) {
      const key = cleanId.toLowerCase().includes('meera') || cleanId === 'pat-2' || cleanId === '6a9e533f65c0817eb2016cc9' ? 'pat-2' : 'pat-1';
      return defaultGameSessionsByPatient[key] || defaultGameSessionsByPatient['pat-1'] || [];
    }
    return [];
  }
}

// 8f. Record Game Session in MongoDB
export async function recordGameSessionApi(patientId, gameData) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/patients/${patientId}/games`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(gameData)
    }, 2500);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn('Failed to record game session:', err.message);
    return null;
  }
}

// 8b. Dismiss Overdue Alert by Caregiver (Issue 1)
export async function dismissReminderApi(reminderId) {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/reminders/${reminderId}/dismiss`, {
      method: 'PATCH',
      headers: getAuthHeaders()
    }, 2000);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn(`⚠️ Could not dismiss reminder ${reminderId} in backend:`, err.message);
    return null;
  }
}

// 8c. Fetch Active Overdue Alerts Directly from MongoDB
export async function fetchActiveAlertsApi() {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/reminders/alerts`, {
      headers: getAuthHeaders()
    }, 2000);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    const data = await response.json();
    return data.alerts || [];
  } catch (err) {
    console.warn('⚠️ Could not fetch real alerts from backend:', err.message);
    return null;
  }
}

// 9. Send Patient AI Chat Message (Gemini Backend with Timeout & Safe JSON Parsing)
export async function sendPatientChatMessage(patientId, message, history = [], audioData = null, mimeType = null, language = null) {
  const cleanId = String(patientId?._id || patientId?.id || patientId || 'default');
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/patients/${cleanId}/chat`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ message, history, audioData, mimeType, language })
    }, 15000);

    return await parseApiResponse(response, 'Saathi chat request failed');
  } catch (err) {
    const normalized = normalizeApiError(err, 'Unable to reach Saathi right now.');
    console.error('Patient Chat API error:', normalized.message);
    throw normalized;
  }
}

// 10. Submit Completed Game Session (POST /api/game-sessions)
export async function submitGameSessionApi(sessionData) {
  try {
    const token = localStorage.getItem('smriti_patient_token') || localStorage.getItem('smriti_caregiver_token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(`${API_BASE_URL}/game-sessions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(sessionData)
    });

    if (!response.ok) {
      // Fallback endpoint: /api/patients/:id/games
      if (sessionData.patientId) {
        const fallbackRes = await fetch(`${API_BASE_URL}/patients/${sessionData.patientId}/games`, {
          method: 'POST',
          headers,
          body: JSON.stringify(sessionData)
        });
        if (fallbackRes.ok) return await fallbackRes.json();
      }
      throw new Error(`HTTP error ${response.status}`);
    }

    return await response.json();
  } catch (err) {
    console.warn('Game session API error (may be offline):', err.message);
    throw err;
  }
}

// 11. Fetch Real ML Cognitive Health Score & Clinical Status (GET /api/game-sessions/ml-health-score/:patientId)
export async function fetchPatientMLHealthScore(patientId) {
  const cleanId = patientId?._id || patientId?.id || patientId;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s safety timeout

  try {
    const token = localStorage.getItem('smriti_caregiver_token') || localStorage.getItem('smriti_patient_token');
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(`${API_BASE_URL}/game-sessions/ml-health-score/${cleanId}`, {
      headers,
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}`);
    }
    return await response.json();
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn('ML health score API warning (fallback active):', err.message);
    const isDemoId = cleanId === 'pat-1' || cleanId === 'pat-2' || cleanId === '6a9e533f65c0817eb2016cc8' || cleanId === '6a9e533f65c0817eb2016cc9' || (typeof cleanId === 'string' && (cleanId.toLowerCase().includes('ramesh') || cleanId.toLowerCase().includes('meera')));
    if (isDemoId) {
      return {
        cognitiveHealthScore: 88,
        clinicalStatus: 'Stable',
        source: 'fallback',
        weeklyAggregates: { gamesPlayedThisWeek: 4, avgReactionTime: 2.8, totalMistakesThisWeek: 2 }
      };
    }
    return {
      cognitiveHealthScore: 0,
      clinicalStatus: 'Pending Assessment',
      source: 'baseline',
      weeklyAggregates: { gamesPlayedThisWeek: 0, avgReactionTime: 0, totalMistakesThisWeek: 0 }
    };
  }
}

// 12. Direct Adaptive Difficulty Evaluation (POST /api/game-sessions/adaptive-difficulty)
export async function fetchAdaptiveDifficultyApi(telemetry) {
  try {
    const response = await fetch(`${API_BASE_URL}/game-sessions/adaptive-difficulty`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(telemetry)
    });
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn('Adaptive difficulty API warning:', err.message);
    return { difficulty: 2, reasoning: 'Standard baseline tier active.', source: 'fallback' };
  }
}

// 13. Fetch Last Recommended ML Difficulty for Patient (GET /api/game-sessions/:patientId/last-difficulty?gameType=...)
export async function fetchLastGameDifficulty(patientId, gameType = '') {
  const cleanId = String(patientId?._id || patientId?.id || patientId || 'default');
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    const token = localStorage.getItem('smriti_caregiver_token') || localStorage.getItem('smriti_patient_token');
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const url = `${API_BASE_URL}/game-sessions/${cleanId}/last-difficulty${gameType ? `?gameType=${gameType}` : ''}`;
    const response = await fetch(url, {
      headers,
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      return await response.json();
    }
    throw new Error(`HTTP error ${response.status}`);
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn(`Could not fetch last difficulty for ${gameType} (${cleanId}):`, err.message);
    return {
      status: 'fallback',
      aiDifficulty: 2,
      aiReasoning: 'Standard starting baseline.',
      aiSource: 'fallback',
      hasHistory: false
    };
  }
}

// Fast in-memory caches for speech & translation to achieve 0ms instant playback
const frontendTranslationCache = new Map();
const frontendSynthesisCache = new Map();

// 14. Translate Speech / Reminders into Regional Dialect (POST /api/translation/translate)
export async function translateSpeechApi({ textToSpeak, targetLanguage = 'en' }) {
  if (!textToSpeak) return { translated_text: '', original_text: '', source: 'empty' };

  const cleanLang = (targetLanguage || 'en').split('-')[0].split('_')[0].toLowerCase();
  const cacheKey = `${cleanLang}:${textToSpeak.trim()}`;
  if (frontendTranslationCache.has(cacheKey)) {
    return frontendTranslationCache.get(cacheKey);
  }

  const TRANSLATION_TIMEOUT_MS = 15000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TRANSLATION_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}/translation/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ textToSpeak, targetLanguage: cleanLang }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      frontendTranslationCache.set(cacheKey, data);
      return data;
    }
    throw new Error(`HTTP error ${response.status}`);
  } catch (err) {
    clearTimeout(timeoutId);

    // Direct fallback to ML microservice on Render
    try {
      const directController = new AbortController();
      const directTimeoutId = setTimeout(() => directController.abort(), TRANSLATION_TIMEOUT_MS);

      const directRes = await fetch('https://dementia-ai-engine.onrender.com/speak_regional_reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text_to_speak: textToSpeak,
          target_language: cleanLang
        }),
        signal: directController.signal
      });
      clearTimeout(directTimeoutId);

      if (directRes.ok) {
        const data = await directRes.json();
        const resObj = {
          translated_text: data.translated_text || data.spoken_text || textToSpeak,
          original_text: textToSpeak,
          target_language: targetLanguage,
          source: 'direct_live_api'
        };
        frontendTranslationCache.set(cacheKey, resObj);
        return resObj;
      }
    } catch (directErr) {
      // Graceful fallback
    }

    // Ultimate safe fallback: Return original untranslated text
    return {
      translated_text: textToSpeak,
      original_text: textToSpeak,
      target_language: targetLanguage,
      source: 'fallback_original'
    };
  }
}

// 14b. Synthesize Speech with Bhashini Base64 Audio (POST /api/speech/synthesize)
export async function synthesizeSpeechApi({ textToSpeak, targetLanguage = 'en', signal = null }) {
  if (!textToSpeak) return { audio_base64: null, spoken_text: '', translated_text: '', source: 'empty' };

  const cleanLang = (targetLanguage || 'en').split('-')[0].split('_')[0].toLowerCase();
  const cacheKey = `${cleanLang}:${textToSpeak.trim()}`;
  if (frontendSynthesisCache.has(cacheKey)) {
    return frontendSynthesisCache.get(cacheKey);
  }

  // 20-second timeout for Bhashini Neural generation
  const SYNTHESIS_TIMEOUT_MS = 20000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(new Error('Synthesis timeout after 20s')), SYNTHESIS_TIMEOUT_MS);

  // Link caller's cancellation signal if provided
  const abortHandler = () => controller.abort(new Error('User cancelled speech'));
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      return { audio_base64: null, spoken_text: textToSpeak, translated_text: textToSpeak, source: 'cancelled' };
    }
    signal.addEventListener('abort', abortHandler, { once: true });
  }

  try {
    const response = await fetch(`${API_BASE_URL}/speech/synthesize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ textToSpeak, targetLanguage: cleanLang }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    if (signal) signal.removeEventListener('abort', abortHandler);

    if (response.ok) {
      const data = await response.json();
      if (data && data.audio_base64) {
        frontendSynthesisCache.set(cacheKey, data);
      }
      return data;
    }
    throw new Error(`HTTP error ${response.status}`);
  } catch (err) {
    clearTimeout(timeoutId);

    // Direct fallback to ML microservice on Render with full 20-second window
    try {
      const directController = new AbortController();
      const directTimeoutId = setTimeout(() => directController.abort(new Error('Direct synthesis timeout after 20s')), SYNTHESIS_TIMEOUT_MS);
      const directAbortHandler = () => directController.abort(new Error('User cancelled speech'));

      if (signal) {
        if (signal.aborted) {
          clearTimeout(directTimeoutId);
          return { audio_base64: null, spoken_text: textToSpeak, translated_text: textToSpeak, source: 'cancelled' };
        }
        signal.addEventListener('abort', directAbortHandler, { once: true });
      }

      const directRes = await fetch('https://dementia-ai-engine.onrender.com/synthesize_speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text_to_speak: textToSpeak,
          target_language: cleanLang
        }),
        signal: directController.signal
      });
      clearTimeout(directTimeoutId);
      if (signal) signal.removeEventListener('abort', directAbortHandler);

      if (directRes.ok) {
        const data = await directRes.json();
        const resObj = {
          audio_base64: data.audio_base64 || null,
          spoken_text: data.spoken_text || data.translated_text || textToSpeak,
          translated_text: data.spoken_text || data.translated_text || textToSpeak,
          original_text: textToSpeak,
          target_language: targetLanguage,
          engine: data.engine || 'Official Bhashini API (Live Voice)',
          source: 'direct_microservice'
        };
        if (resObj.audio_base64) {
          frontendSynthesisCache.set(cacheKey, resObj);
        }
        return resObj;
      }
    } catch (directErr) {
      // Fallback
    }

    if (signal) signal.removeEventListener('abort', abortHandler);

    return {
      audio_base64: null,
      spoken_text: textToSpeak,
      translated_text: textToSpeak,
      original_text: textToSpeak,
      target_language: targetLanguage,
      source: 'fallback_error',
      error: err.message
    };
  }
}

// 18. Delete Caregiver Account & Cascade All Associated Patient Records: DELETE /api/caregivers/me
export async function deleteCaregiverAccountApi() {
  const token = localStorage.getItem('smriti_caregiver_token');
  const response = await fetch(`${API_BASE_URL}/caregivers/me`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    }
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to delete caregiver account');
  }

  return await response.json();
}

// =========================================================================
// 19. PERSONAL MEMORY BANK APIS (Voice/Video Diaries, STT, AI Summaries,
//     Yesterday's Greeting, Ask Saathi Retrieval, Memory Timeline)
// =========================================================================

export function getClientDateKey() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

export function getApiMediaUrl(mediaUrl, scope = '') {
  if (!mediaUrl) return null;
  if (mediaUrl.startsWith('http://') || mediaUrl.startsWith('https://') || mediaUrl.startsWith('data:') || mediaUrl.startsWith('blob:')) {
    return mediaUrl;
  }
  const origin = API_BASE_URL.replace(/\/api\/?$/, '');
  const baseUrl = `${origin}${mediaUrl.startsWith('/') ? mediaUrl : `/${mediaUrl}`}`;

  const isCaregiverActive = localStorage.getItem('smriti_caregiver_auth') === 'true' && !!localStorage.getItem('smriti_caregiver_token');
  const token = isCaregiverActive
    ? localStorage.getItem('smriti_caregiver_token')
    : (localStorage.getItem('smriti_patient_token') || localStorage.getItem('smriti_caregiver_token'));

  const params = new URLSearchParams();
  if (token && !token.startsWith('mock.jwt.')) {
    params.set('token', token);
  }
  if (scope) {
    params.set('scope', scope);
  }
  const qs = params.toString();
  return qs ? `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}${qs}` : baseUrl;
}

export async function fetchMemoryConfigStatusApi() {
  const response = await fetchWithTimeout(`${API_BASE_URL}/memories/config-status`, {}, 5000);
  if (!response.ok) return { geminiConfigured: false, timezone: 'Asia/Kolkata' };
  return await response.json();
}

export async function fetchSharedMemoriesApi(patientId, lang = 'en') {
  const cleanId = String(patientId?._id || patientId?.id || patientId || 'default');
  const params = new URLSearchParams({
    clientDate: getClientDateKey(),
    lang: lang || 'en'
  });
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/memories/${cleanId}/shared?${params.toString()}`, {
      headers: getAuthHeaders()
    }, 8000);
    return await parseApiResponse(response, 'Failed to load shared memories');
  } catch (err) {
    throw normalizeApiError(err, 'Failed to load shared memories');
  }
}

export async function toggleMemorySharingApi(patientId, entryId, sharedWithFamily, sharedWithNames = []) {
  const cleanId = String(patientId?._id || patientId?.id || patientId || 'default');
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/memories/${cleanId}/entries/${entryId}/share`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ sharedWithFamily, sharedWithNames })
    }, 8000);
    return await parseApiResponse(response, 'Failed to update sharing permission');
  } catch (err) {
    throw normalizeApiError(err, 'Failed to update sharing permission');
  }
}

export async function fetchYesterdayMemoryGreetingApi(patientId, lang = 'en') {
  const cleanId = String(patientId?._id || patientId?.id || patientId || 'default');
  const params = new URLSearchParams({
    clientDate: getClientDateKey(),
    lang: lang || 'en'
  });
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/memories/${cleanId}/yesterday-greeting?${params.toString()}`, {
      headers: getAuthHeaders()
    }, 8000);
    return await parseApiResponse(response, "Failed to load yesterday's greeting");
  } catch (err) {
    throw normalizeApiError(err, "Failed to load yesterday's greeting");
  }
}

export async function fetchMemoryTimelineApi(patientId, { type = 'all', q = '', mood = 'all', lang = 'en' } = {}) {
  const cleanId = String(patientId?._id || patientId?.id || patientId || 'default');
  const params = new URLSearchParams({
    clientDate: getClientDateKey(),
    lang: lang || 'en'
  });
  if (type && type !== 'all') params.set('type', type);
  if (q && q.trim()) params.set('q', q.trim());
  if (mood && mood !== 'all') params.set('mood', mood);

  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/memories/${cleanId}/timeline?${params.toString()}`, {
      headers: getAuthHeaders()
    }, 8000);
    return await parseApiResponse(response, 'Failed to load memory timeline');
  } catch (err) {
    throw normalizeApiError(err, 'Failed to load memory timeline');
  }
}

export async function transcribeMemoryMediaApi(patientId, { mediaData, mimeType, language = 'en', existingTranscript = '' }) {
  const cleanId = String(patientId?._id || patientId?.id || patientId || 'default');
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/memories/${cleanId}/transcribe`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ mediaData, mimeType, language, existingTranscript })
    }, 25000);
    return await parseApiResponse(response, 'Transcription failed');
  } catch (err) {
    throw normalizeApiError(err, 'Transcription request failed');
  }
}

export async function createMemoryEntryApi(patientId, payload) {
  const cleanId = String(patientId?._id || patientId?.id || patientId || 'default');
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/memories/${cleanId}/entries`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        ...payload,
        clientDate: payload.clientDate || getClientDateKey()
      })
    }, 25000);
    return await parseApiResponse(response, 'Failed to save memory entry');
  } catch (err) {
    throw normalizeApiError(err, 'Failed to save memory entry');
  }
}

export async function updateMemoryEntryApi(patientId, entryId, updates) {
  const cleanId = String(patientId?._id || patientId?.id || patientId || 'default');
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/memories/${cleanId}/entries/${entryId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates)
    }, 10000);
    return await parseApiResponse(response, 'Failed to update memory entry');
  } catch (err) {
    throw normalizeApiError(err, 'Failed to update memory entry');
  }
}

export async function deleteMemoryEntryApi(patientId, entryId, lang = 'en') {
  const cleanId = String(patientId?._id || patientId?.id || patientId || 'default');
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/memories/${cleanId}/entries/${entryId}?lang=${encodeURIComponent(lang)}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    }, 8000);
    return await parseApiResponse(response, 'Failed to delete memory entry');
  } catch (err) {
    throw normalizeApiError(err, 'Failed to delete memory entry');
  }
}

export async function generateDailySummaryApi(patientId, { dateKey, language = 'en' } = {}) {
  const cleanId = String(patientId?._id || patientId?.id || patientId || 'default');
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/memories/${cleanId}/summaries/generate`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        dateKey: dateKey || getClientDateKey(),
        clientDate: getClientDateKey(),
        language
      })
    }, 15000);
    return await parseApiResponse(response, 'Failed to generate daily summary');
  } catch (err) {
    throw normalizeApiError(err, 'Failed to generate daily summary');
  }
}

export async function askSaathiMemoryApi(patientId, { question, history = [], language = 'en' }) {
  const cleanId = String(patientId?._id || patientId?.id || patientId || 'default');
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/memories/${cleanId}/ask-saathi`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        question,
        history,
        language,
        clientDate: getClientDateKey()
      })
    }, 15000);
    return await parseApiResponse(response, 'Ask Saathi request failed');
  } catch (err) {
    throw normalizeApiError(err, 'Ask Saathi request failed');
  }
}



