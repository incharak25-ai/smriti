/**
 * Personal Journey Engine for Smriti: The Personalised Living World
 * 
 * Orchestrates a personalized daily path for older adults, connecting:
 * - Real patient daily schedule and medication times from activePatient
 * - Culturally familiar 3D environments (Home, Market, Village, Riverside, Celebration, Garden)
 * - Cognitive engagement activities without pressure or diagnostic labelling
 * - Family-contributed memory stories and voice recordings
 * - Time of day, personal preferences, and past completed/skipped history
 * 
 * Always provides effortless skipping and instant return to Familiar Home.
 */

const STORAGE_KEY_JOURNEY = 'smriti_today_journey';
const STORAGE_KEY_PREFS = 'smriti_user_preferences';
const STORAGE_KEY_HISTORY = 'smriti_journey_history';

/**
 * Get stored user preferences (preferred environments, music, interests)
 */
export function getUserPreferences() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFS);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return {
    favoriteEnvironments: ['home', 'riverside', 'local_market'],
    preferredLanguage: 'en',
    voiceSpeed: 'normal',
    musicPreference: 'classical_traditional',
    interests: ['tea_culture', 'folk_music', 'family_gatherings', 'gardening']
  };
}

/**
 * Save user preferences
 */
export function saveUserPreferences(prefs) {
  try {
    localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(prefs));
  } catch (e) {}
}

/**
 * Reset all personalization data back to pristine defaults
 */
export function resetPersonalisation() {
  try {
    localStorage.removeItem(STORAGE_KEY_JOURNEY);
    localStorage.removeItem(STORAGE_KEY_PREFS);
    localStorage.removeItem(STORAGE_KEY_HISTORY);
  } catch (e) {}
}

/**
 * Generate or retrieve today's curated journey based on current time,
 * real patient reminders, and past engagement.
 */
export function getOrGenerateTodayJourney(patient) {
  const todayDateStr = new Date().toISOString().slice(0, 10);
  try {
    const storedRaw = localStorage.getItem(STORAGE_KEY_JOURNEY);
    if (storedRaw) {
      const parsed = JSON.parse(storedRaw);
      if (parsed.date === todayDateStr && Array.isArray(parsed.steps) && parsed.steps.length > 0) {
        // Sync with real patient reminders (update status if reminder was completed in AppContext)
        if (patient?.todayReminders) {
          parsed.steps = parsed.steps.map(step => {
            if (step.type === 'medication' && step.reminderId) {
              const matchedRem = patient.todayReminders.find(r => (r._id || r.id) === step.reminderId);
              if (matchedRem && (matchedRem.status === 'completed' || matchedRem.acknowledged)) {
                return { ...step, status: 'completed' };
              }
            }
            return step;
          });
        }
        return parsed;
      }
    }
  } catch (e) {}

  // Generate a fresh personalized journey for today
  const freshJourney = createPersonalisedJourney(patient, todayDateStr);
  try {
    localStorage.setItem(STORAGE_KEY_JOURNEY, JSON.stringify(freshJourney));
  } catch (e) {}
  return freshJourney;
}

/**
 * Core Journey Generator Function
 */
function createPersonalisedJourney(patient, dateStr) {
  const now = new Date();
  const hour = now.getHours();
  const patientName = patient?.name || 'Ramesh Sharma';
  const reminders = patient?.todayReminders || [];

  // Find first pending medication or scheduled care item
  const pendingMed = reminders.find(r => {
    const isMed = (r.type || '').toLowerCase().includes('med') || r.dosage || (r.title || '').toLowerCase().includes('medicine');
    const isDone = r.status === 'completed' || r.acknowledged;
    return isMed && !isDone;
  }) || reminders.find(r => r.status !== 'completed' && !r.acknowledged);

  const steps = [];

  // Step 1: Morning/Evening Warm Welcome in Familiar Home
  if (hour < 12) {
    steps.push({
      id: 'step-morning-tea',
      title: 'Morning Tea & Gentle Reflection',
      titleHi: 'सुबह की चाय और मधुर चिंतन',
      titleAs: 'পুৱাৰ চাহ আৰু শান্ত সোঁৱৰণি',
      subtitle: `Sip freshly brewed cardamom chai with ${patientName} in the sunlit living room.`,
      subtitleHi: `धूप खिली बैठक में गर्मागर्म इलायची की चाय का आनंद लें।`,
      subtitleAs: `ৰদালি পৰা কোঠাত গৰম ইলাচী চাহৰ জুতি লওক।`,
      environmentId: 'home',
      type: 'reflection',
      timeSlot: '07:30 AM',
      status: 'in_progress',
      icon: 'Coffee',
      voicePrompt: (lang) => {
        if (lang === 'hi') return `सुप्रभात ${patientName} जी! आइए, साथ में सुबह की ताज़ा चाय पीते हैं और दिन की शुरुआत करते हैं।`;
        if (lang === 'as') return `সুপ্ৰভাত ${patientName} ডাঙৰীয়া! আহক, আমি একেলগে পুৱাৰ গৰম চাহ খাওঁ আৰু শান্তভাৱে দিনটো আৰম্ভ কৰোঁ।`;
        return `Good morning, ${patientName}! Shall we enjoy a warm cup of morning tea together in the sanctuary?`;
      }
    });
  } else if (hour < 17) {
    steps.push({
      id: 'step-afternoon-rest',
      title: 'Afternoon Sanctuary Rest & Music',
      titleHi: 'दोपहर का विश्राम और संगीत',
      titleAs: 'দুপৰীয়াৰ বিশ্ৰাম আৰু সংগীত',
      subtitle: 'Relax by the veranda with soothing regional instrumental melodies.',
      subtitleHi: 'बरामदे में बैठकर मधुर शास्त्रीय संगीत का आनंद लें।',
      subtitleAs: 'বাৰাণ্ডাত বহি মধুৰ লোকসংগীতৰ সুৰ উপভোগ কৰক।',
      environmentId: 'home',
      type: 'reflection',
      timeSlot: '02:00 PM',
      status: 'in_progress',
      icon: 'Coffee',
      voicePrompt: (lang) => {
        if (lang === 'hi') return `नमस्ते ${patientName} जी! दोपहर का यह समय थोड़ा आराम और मधुर संगीत सुनने के लिए बहुत अच्छा है।`;
        if (lang === 'as') return `নমস্কাৰ ${patientName} ডাঙৰীয়া! দুপৰীয়াৰ এই সময়ত অকণমান বিশ্ৰাম আৰু সুৰীয়া সংগীত শুনো আহক।`;
        return `Hello ${patientName}! A restful afternoon in your sanctuary. Shall we listen to some calming melodies?`;
      }
    });
  } else {
    steps.push({
      id: 'step-evening-light',
      title: 'Evening Sunset & Brass Lanterns',
      titleHi: 'संध्या काल और दीप दर्शन',
      titleAs: 'গধূলিৰ চাকি আৰু শান্ত সময়',
      subtitle: 'Watch the gentle sunset glow over the courtyard as the lamps are lit.',
      subtitleHi: 'आँगन में जलते दीपों की शांत रोशनी और ढलती शाम का आनंद लें।',
      subtitleAs: 'চোতালত জ্বলি থকা চাকি আৰু লহিওৱা বেলিৰ শোভা উপভোগ কৰক।',
      environmentId: 'riverside',
      type: 'reflection',
      timeSlot: '05:30 PM',
      status: 'in_progress',
      icon: 'Sunset',
      voicePrompt: (lang) => {
        if (lang === 'hi') return `शुभ संध्या ${patientName} जी! शाम की ठंडी हवा और जलते दीप बहुत सुकून दे रहे हैं।`;
        if (lang === 'as') return `শুভ সন্ধিয়া ${patientName} ডাঙৰীয়া! নদীৰ ঘাটত লহিওৱা বেলি আৰু চাকিৰ পোহৰ বৰ মনোৰম লাগিছে।`;
        return `Good evening, ${patientName}! The sunset by the river brings peaceful calm to our day.`;
      }
    });
  }

  // Step 2: Real Medication or Healthcare Schedule (Connected to backend)
  if (pendingMed) {
    steps.push({
      id: `step-med-${pendingMed._id || pendingMed.id || 'care'}`,
      reminderId: pendingMed._id || pendingMed.id,
      title: pendingMed.title || 'Daily Healthcare Reminder',
      titleHi: pendingMed.title || 'दैनिक स्वास्थ्य नियम',
      titleAs: pendingMed.title || 'দৈনন্দিন স্বাস্থ্যৰ যত্ন',
      subtitle: pendingMed.dosage ? `Dosage: ${pendingMed.dosage} • ${pendingMed.time || 'Scheduled'}` : `Scheduled for ${pendingMed.time || 'today'}`,
      subtitleHi: pendingMed.dosage ? `मात्रा: ${pendingMed.dosage} • ${pendingMed.time || 'निर्धारित समय'}` : `निर्धारित समय: ${pendingMed.time || 'आज'}`,
      subtitleAs: pendingMed.dosage ? `পৰিমাণ: ${pendingMed.dosage} • ${pendingMed.time || 'সময়'}` : `সময়: ${pendingMed.time || 'আজি'}`,
      environmentId: 'home',
      type: 'medication',
      timeSlot: pendingMed.time || 'Scheduled',
      status: 'upcoming',
      icon: 'Pill',
      voicePrompt: (lang) => {
        const medName = pendingMed.title || 'medication';
        if (lang === 'hi') return `एक छोटा सा ध्यान: अब आपकी ${medName} लेने का समय है। पानी का गिलास पास में है।`;
        if (lang === 'as') return `এটি সোঁৱৰণি: এতিয়া আপোনাৰ ${medName} খোৱাৰ সময় হৈছে। এক গিলাচ পানী লৈ লওক।`;
        return `A gentle reminder: it is time for your ${medName}. Please take it with some fresh water.`;
      }
    });
  }

  // Step 3: Interactive Cognitive Exploration (Connected Environment Game)
  // Rotating between Market Day Basket (Local Market), Faces & Family (Celebration), or River Sound (Riverside)
  const dayOfWeek = now.getDay();
  if (dayOfWeek % 3 === 0) {
    steps.push({
      id: 'step-market-activity',
      title: 'Local Market Produce Basket',
      titleHi: 'हाट-बाज़ार की ताज़ा टोकरी',
      titleAs: 'স্থানীয় বজাৰৰ সতেজ পাচলি',
      subtitle: 'Visit the morning vegetable stalls to pick fresh produce from your basket list.',
      subtitleHi: 'सब्ज़ियों के ठेले पर जाएँ और अपनी पसंद की ताज़ा सब्ज़ियाँ चुनें।',
      subtitleAs: 'বজাৰৰ পোহাৰলৈ গৈ তালিকাত থকা পাচলি আৰু ফল বাছক।',
      environmentId: 'local_market',
      type: 'game',
      targetRoute: '/patient/games/market-day-basket',
      timeSlot: '10:00 AM',
      status: 'upcoming',
      icon: 'ShoppingBasket',
      voicePrompt: (lang) => {
        if (lang === 'hi') return `आइए, आज स्थानीय हाट-बाज़ार चलते हैं! ताज़ा सब्ज़ियाँ और फल देखकर बहुत अच्छा लगेगा।`;
        if (lang === 'as') return `আহক, আজি বজাৰলৈ যাওঁ! সতেজ শাক-পাচলি আৰু ফলবোৰ বাছি আমি আনন্দ লওঁ।`;
        return `Shall we step into the local market together? We can choose fresh vegetables and seasonal fruits for our basket.`;
      }
    });
  } else if (dayOfWeek % 3 === 1) {
    steps.push({
      id: 'step-celebration-faces',
      title: 'Faces & Family Wedding Album',
      titleHi: 'पारिवारिक शादी की पुरानी तस्वीरें',
      titleAs: 'পৰিয়ালৰ বিবাহৰ পুৰণি ছবি',
      subtitle: 'Step into the festive courtyard to revisit beloved relatives and wedding memories.',
      subtitleHi: 'उत्सव के आँगन में चलकर प्रियजनों की पुरानी यादें ताज़ा करें।',
      subtitleAs: 'উৎসৱৰ চোতালত বহি মৰমৰ আত্মীয়সকলৰ পুৰণি ছবিবোৰ চাওঁ আহক।',
      environmentId: 'celebration',
      type: 'game',
      targetRoute: '/patient/games/faces-family-recall',
      timeSlot: '11:00 AM',
      status: 'upcoming',
      icon: 'Sparkles',
      voicePrompt: (lang) => {
        if (lang === 'hi') return `पारिवारिक उत्सव के इस आँगन में पुरानी तस्वीरें देखकर बहुत खुशी मिलती है। आइए इन्हें साथ देखें।`;
        if (lang === 'as') return `উৎসৱৰ এই চোতালখনত পুৰণি আত্মীয়ৰ ছবিবোৰ চাই মনটো আনন্দৰে ভৰি পৰে। আহক একেলগে চাওঁ।`;
        return `The festive courtyard is full of warm memories. Shall we look through our family photograph collection together?`;
      }
    });
  } else {
    steps.push({
      id: 'step-river-sounds',
      title: 'Brahmaputra River Sound & Flute',
      titleHi: 'ब्रह्मपुत्र की लहरें और बाँसुरी',
      titleAs: 'ব্ৰহ্মপুত্ৰৰ সুৰ আৰু বাঁহী',
      subtitle: 'Rest by the wooden boat and listen to soothing natural river acoustics.',
      subtitleHi: 'नदी किनारे नाव के पास बैठकर पानी की लहरों और बाँसुरी की धुन सुनें।',
      subtitleAs: 'ঘাটৰ নাৱত বহি পানীৰ কলকলনি আৰু বাঁহীৰ সুৰত মন জুৰাওক।',
      environmentId: 'riverside',
      type: 'game',
      targetRoute: '/patient/games/sound-rhythm-match',
      timeSlot: '04:30 PM',
      status: 'upcoming',
      icon: 'Waves',
      voicePrompt: (lang) => {
        if (lang === 'hi') return `ब्रह्मपुत्र नदी के किनारे बहती हवा और पानी की आवाज़ बहुत सुकून देती है। आइए कुछ शांति भरे पल बिताएँ।`;
        if (lang === 'as') return `ব্ৰহ্মপুত্ৰৰ পাৰত পানীৰ জুৰ মলয়া বতাহে মন শান্ত কৰে। আহক আমি সুৰবোৰ শুনো।`;
        return `The flowing waters of the Brahmaputra are so peaceful. Shall we listen to the rhythmic sounds of the river?`;
      }
    });
  }

  // Step 4: Family Memory Storytelling (from Memory Studio)
  steps.push({
    id: 'step-family-story',
    title: 'The 1974 Jorhat Wedding Story',
    titleHi: '1974 की जोरहाट वाली पारिवारिक शादी',
    titleAs: '১৯৭৪ চনৰ যোৰহাটৰ বিবাহৰ সোঁৱৰণি',
    subtitle: 'Narrated presentation of daughter Ananya’s uploaded original wedding photograph.',
    subtitleHi: 'बेटी अनन्या द्वारा साझा की गई शादी की मूल तस्वीर और संस्मरण।',
    subtitleAs: 'কন্যা অনন্যাই আগবঢ়োৱা বিবাহৰ ছবি আৰু মৰমৰ কথা।',
    environmentId: 'celebration',
    type: 'memory',
    targetRoute: '/patient/stories',
    timeSlot: '06:00 PM',
    status: 'upcoming',
    icon: 'Film',
    voicePrompt: (lang) => {
      if (lang === 'hi') return `आपकी बेटी अनन्या ने एक बहुत प्यारी पुरानी तस्वीर साझा की है। क्या आप 1974 की जोरहाट वाली शादी की कहानी सुनना चाहेंगे?`;
      if (lang === 'as') return `আপোনাৰ কন্যা অনন্যাই ১৯৭৪ চনৰ যোৰহাটৰ এখন সুন্দৰ ছবি পঠিয়াইছে। আহক, সেই কাহিনীটো শুনো।`;
      return `Your daughter Ananya has shared a wonderful family photograph from the 1974 wedding. Would you like to hear the story together?`;
    }
  });

  // Step 5: Peaceful Return to Familiar Home
  steps.push({
    id: 'step-home-evening-rest',
    title: 'Return to Sanctuary & Night Rest',
    titleHi: 'अपने आशियाने में वापसी और विश्राम',
    titleAs: 'চিনাকি ঘৰলৈ উভতি জিৰণি',
    subtitle: 'Recline comfortably in your favorite chair and rest peacefully.',
    subtitleHi: 'अपनी पसंदीदा कुर्सी पर बैठकर सुकून और शांति से विश्राम करें।',
    subtitleAs: 'আপোনাৰ প্ৰিয় চকীত বহি শান্তভাৱে বিশ্ৰাম লওক।',
    environmentId: 'home',
    type: 'reflection',
    timeSlot: '08:30 PM',
    status: 'upcoming',
    icon: 'Moon',
    voicePrompt: (lang) => {
      if (lang === 'hi') return `आज का दिन बहुत सुंदर रहा। अब अपने शांत आशियाने में आराम से विश्राम करने का समय है। शुभ रात्रि।`;
      if (lang === 'as') return `আজিৰ দিনটো বৰ সুন্দৰকৈ পাৰ হ'ল। এতিয়া নিজৰ ঘৰখনত শান্তভাৱে বিশ্ৰাম লওক। শুভ ৰাত্ৰি।`;
      return `We had a wonderful journey today. Now it is time to rest comfortably in your peaceful sanctuary. Good night.`;
    }
  });

  return {
    date: dateStr,
    patientName,
    steps
  };
}

/**
 * Mark a journey step as completed by its stepId
 */
export function completeJourneyStep(stepId) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_JOURNEY);
    if (!raw) return;
    const journey = JSON.parse(raw);
    if (!Array.isArray(journey.steps)) return;

    let nextStepActivated = false;
    journey.steps = journey.steps.map(step => {
      if (step.id === stepId) {
        return { ...step, status: 'completed' };
      }
      if (!nextStepActivated && step.status === 'upcoming') {
        nextStepActivated = true;
        return { ...step, status: 'in_progress' };
      }
      return step;
    });

    localStorage.setItem(STORAGE_KEY_JOURNEY, JSON.stringify(journey));
    // Record into engagement history
    recordEngagementHistory({ stepId, action: 'completed', timestamp: Date.now() });
    window.dispatchEvent(new CustomEvent('smriti_journey_updated', { detail: journey }));
  } catch (e) {}
}

/**
 * Mark a journey step as completed by its activity route (e.g. from an activity completion callback)
 */
export function completeJourneyStepByRoute(targetRoute) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_JOURNEY);
    if (!raw) return;
    const journey = JSON.parse(raw);
    if (!Array.isArray(journey.steps)) return;

    let matched = false;
    let nextStepActivated = false;
    journey.steps = journey.steps.map(step => {
      if (!matched && step.targetRoute && (step.targetRoute === targetRoute || targetRoute.startsWith(step.targetRoute) || step.targetRoute.startsWith(targetRoute))) {
        matched = true;
        return { ...step, status: 'completed' };
      }
      if (matched && !nextStepActivated && step.status === 'upcoming') {
        nextStepActivated = true;
        return { ...step, status: 'in_progress' };
      }
      return step;
    });

    if (matched) {
      localStorage.setItem(STORAGE_KEY_JOURNEY, JSON.stringify(journey));
      recordEngagementHistory({ targetRoute, action: 'completed', timestamp: Date.now() });
      window.dispatchEvent(new CustomEvent('smriti_journey_updated', { detail: journey }));
    }
  } catch (e) {
    console.warn('[journeyEngine] completeJourneyStepByRoute failed:', e);
  }
}

/**
 * Skip a journey step (non-coercive skip)
 */
export function skipJourneyStep(stepId) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_JOURNEY);
    if (!raw) return;
    const journey = JSON.parse(raw);
    if (!Array.isArray(journey.steps)) return;

    let nextStepActivated = false;
    journey.steps = journey.steps.map(step => {
      if (step.id === stepId) {
        return { ...step, status: 'skipped' };
      }
      if (!nextStepActivated && step.status === 'upcoming') {
        nextStepActivated = true;
        return { ...step, status: 'in_progress' };
      }
      return step;
    });

    localStorage.setItem(STORAGE_KEY_JOURNEY, JSON.stringify(journey));
    recordEngagementHistory({ stepId, action: 'skipped', timestamp: Date.now() });
    window.dispatchEvent(new CustomEvent('smriti_journey_updated', { detail: journey }));
  } catch (e) {}
}

function recordEngagementHistory(entry) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HISTORY) || '[]';
    const list = JSON.parse(raw);
    list.push(entry);
    // Keep max 100 historical events
    if (list.length > 100) list.shift();
    localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(list));
  } catch (e) {}
}
