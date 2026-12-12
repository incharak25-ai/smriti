/**
 * Environment Registry for Smriti: The Personalised Living World
 * 
 * Defines the 6 authentic, distinct cultural environments with their
 * visual identities, atmospheres, camera framing, interactive objects,
 * connected cognitive activities, and procedural 3D builders.
 */

export const ENVIRONMENTS = [
  {
    id: 'home',
    name: 'Familiar Home',
    nameHi: 'अपना घर',
    nameAs: 'চিনাকি ঘৰ',
    tagline: 'Warm living room with tea table & family memories',
    taglineHi: 'चाय की मेज़ और पारिवारिक यादों से सजा घर',
    taglineAs: 'চাহৰ মেজ আৰু চিনাকি ছবিৰে সজোৱা ঘৰখন',
    category: 'sanctuary',
    icon: 'Home',
    defaultAtmosphere: 'morning',
    ambientSoundType: 'breeze_birds',
    cameraPreset: {
      pos: [0.05, 1.62, 2.70],
      target: [0.0, 1.02, -0.85]
    },
    cameraPresets: {
      overview: { pos: [0.05, 1.62, 2.70], target: [0.0, 1.02, -0.85], label: 'Living Room' },
      table: { pos: [0.05, 1.25, 0.55], target: [0.0, 0.94, -0.65], label: 'Chai Table' },
      window: { pos: [0.0, 1.85, -1.4], target: [0.0, 1.85, -3.8], label: 'Garden Window' },
      plants: { pos: [0.85, 1.4, -2.2], target: [0.75, 1.15, -3.5], label: 'Tulsi & Urli' },
      gallery: { pos: [2.2, 1.95, -0.6], target: [3.92, 2.05, -0.6], label: 'Memory Wall' }
    },
    connectedActivity: {
      id: 'daily-routine-sequencer',
      name: 'Daily Routine Sequencer',
      nameHi: 'दैनिक दिनचर्या क्रम',
      nameAs: 'দৈনন্দিন নিয়মৰ অনুক্ৰম',
      route: '/patient/games/daily-routine-sequencer',
      description: 'Arrange daily moments like morning tea, prayer, and rest in order.'
    },
    hotspots: [
      { id: 'chai_cup', name: 'Fresh Morning Chai', action: 'sip_tea', hint: 'Warm tea with ginger & cardamom' },
      { id: 'memory_wall', name: 'Family Photo Gallery', action: 'view_stories', hint: 'Revisit cherished memories' },
      { id: 'tulsi_plant', name: 'Sacred Tulsi Plant', action: 'admire_plant', hint: 'Fragrant basil leaves' }
    ]
  },
  {
    id: 'assamese_village',
    name: 'Assamese Village',
    nameHi: 'असमिया गाँव',
    nameAs: 'অসমীয়া গাঁও',
    tagline: 'Peaceful rural courtyard with bamboo groves & tea gardens',
    taglineHi: 'बाँस के झुरमुट और चाय के बागानों से घिरा शांत आँगन',
    taglineAs: 'বাঁহ গছ আৰু চাহ বাগিচাৰে পৰিবেষ্টিত গাঁৱৰ চোতাল',
    category: 'heritage',
    icon: 'Trees',
    defaultAtmosphere: 'morning',
    ambientSoundType: 'village_pastoral',
    cameraPreset: {
      pos: [0.0, 1.8, 3.2],
      target: [0.0, 1.1, -1.0]
    },
    cameraPresets: {
      overview: { pos: [0.0, 1.8, 3.2], target: [0.0, 1.1, -1.0], label: 'Village Courtyard' },
      bamboo: { pos: [-1.8, 1.5, 0.5], target: [-3.5, 1.4, -1.5], label: 'Bamboo Grove' },
      cottage: { pos: [0.5, 1.4, 0.2], target: [1.2, 1.3, -2.0], label: 'Traditional Cottage' },
      teagarden: { pos: [0.0, 2.0, 1.0], target: [0.0, 2.2, -5.0], label: 'Tea Garden Vista' }
    },
    connectedActivity: {
      id: 'daily-routine-sequencer',
      name: 'Village Morning Walk',
      nameHi: 'गाँव की सुबह की सैर',
      nameAs: 'গাঁৱৰ পুৱাৰ খোজকাঢ়া',
      route: '/patient/games/daily-routine-sequencer',
      description: 'Experience the calm morning routines of rural life.'
    },
    hotspots: [
      { id: 'japi_hat', name: 'Traditional Assamese Japi', action: 'inspect_japi', hint: 'Woven cane sun hat with colorful motifs' },
      { id: 'bell_metal_xorai', name: 'Brass Xorai Offering', action: 'inspect_xorai', hint: 'Traditional bell-metal tray of respect' },
      { id: 'dhol_drum', name: 'Bihu Dhol Drum', action: 'play_dhol', hint: 'Rhythmic celebrations of spring' }
    ]
  },
  {
    id: 'local_market',
    name: 'Local Market',
    nameHi: 'स्थानीय बाज़ार',
    nameAs: 'স্থানীয় বজাৰ',
    tagline: 'Bustling vegetable stalls, fresh produce & friendly chatter',
    taglineHi: 'ताज़ा सब्ज़ियों के ठेले, रंग-बिरंगे फल और चहल-पहल',
    taglineAs: 'শাক-পাচলিৰ পোহাৰ, সতেজ ফল-মূল আৰু চিনাকি হাঁহি',
    category: 'community',
    icon: 'ShoppingBasket',
    defaultAtmosphere: 'morning',
    ambientSoundType: 'market_bustle',
    cameraPreset: {
      pos: [0.0, 1.65, 3.0],
      target: [0.0, 1.05, -0.6]
    },
    cameraPresets: {
      overview: { pos: [0.0, 1.65, 3.0], target: [0.0, 1.05, -0.6], label: 'Market Stall' },
      scale: { pos: [0.1, 1.35, 0.6], target: [0.0, 1.05, -0.4], label: 'Weighing Scale' },
      produce: { pos: [-1.2, 1.4, 0.8], target: [-1.4, 0.95, -0.5], label: 'Fresh Vegetables' },
      spices: { pos: [1.2, 1.4, 0.8], target: [1.4, 0.95, -0.5], label: 'Spices & Fruits' }
    },
    connectedActivity: {
      id: 'market-day-basket',
      name: 'Market Day Basket',
      nameHi: 'हाट-बाज़ार की टोकरी',
      nameAs: 'বজাৰৰ সঁজুলি বুটলা',
      route: '/patient/games/market-day-basket',
      description: 'Select familiar vegetables, fruits and spices from your morning shopping list.'
    },
    hotspots: [
      { id: 'brass_scale', name: 'Traditional Balance Scale', action: 'weigh_items', hint: 'Brass weights on a hanging balance' },
      { id: 'vegetable_basket', name: 'Basket of King Chillies & Gourds', action: 'open_market_game', hint: 'Fresh regional produce from local farms' },
      { id: 'jute_sacks', name: 'Jute Sacks of Rice & Spices', action: 'inspect_spices', hint: 'Aromatic turmeric, ginger & Joha rice' }
    ]
  },
  {
    id: 'riverside',
    name: 'Brahmaputra Riverside',
    nameHi: 'ब्रह्मपुत्र नदी तट',
    nameAs: 'ব্ৰহ্মপুত্ৰৰ ঘাট',
    tagline: 'Serene flowing river with wooden country boats & sunset breeze',
    taglineHi: 'शांत बहती नदी, तैरती नावें और ढलते सूरज की सुनहरी किरणें',
    taglineAs: 'শান্ত নদীৰ পাৰ, ঘাটত বন্ধা নাৱ আৰু জুৰ মলয়া বতাহ',
    category: 'nature',
    icon: 'Waves',
    defaultAtmosphere: 'sunset',
    ambientSoundType: 'river_waves',
    cameraPreset: {
      pos: [0.0, 1.7, 3.2],
      target: [0.0, 1.1, -1.2]
    },
    cameraPresets: {
      overview: { pos: [0.0, 1.7, 3.2], target: [0.0, 1.1, -1.2], label: 'Riverbank Ghat' },
      boat: { pos: [-1.4, 1.3, 0.8], target: [-1.8, 0.85, -1.0], label: 'Country Wooden Boat' },
      water: { pos: [0.0, 1.2, 0.5], target: [0.0, 0.6, -3.0], label: 'Flowing Water' },
      horizon: { pos: [0.0, 1.9, 2.0], target: [0.0, 1.6, -6.0], label: 'Sunset Horizon' }
    },
    connectedActivity: {
      id: 'sound-rhythm-match',
      name: 'River Sound & Music Recall',
      nameHi: 'नदी की ध्वनि और संगीत',
      nameAs: 'নদীৰ সুৰ আৰু সংগীত',
      route: '/patient/games/sound-rhythm-match',
      description: 'Listen to the soothing sounds of water ripples, boat oars, and melodic flutes.'
    },
    hotspots: [
      { id: 'wooden_boat', name: 'Moored Country Boat', action: 'board_boat', hint: 'Handcrafted wooden canoe resting by the ghat' },
      { id: 'stone_ghat', name: 'Stone Steps to the Water', action: 'dip_toes', hint: 'Cool river water gently lapping the stones' },
      { id: 'sunset_lantern', name: 'Ghat Brass Lantern', action: 'light_lantern', hint: 'Warm golden flame flickering at dusk' }
    ]
  },
  {
    id: 'celebration',
    name: 'Family Celebration',
    nameHi: 'पारिवारिक उत्सव',
    nameAs: 'পৰিয়ালৰ উৎসৱ',
    tagline: 'Festive wedding courtyard with marigold garlands & brass lamps',
    taglineHi: 'गेंदे के फूलों के तोरण, झिलमिलाते दीये और उत्सव की खुशियाँ',
    taglineAs: 'গাঁধুমালীৰ মালা, জ্বলি থকা চাকি আৰু আত্মীয়ৰ হাঁহি',
    category: 'heritage',
    icon: 'Sparkles',
    defaultAtmosphere: 'evening',
    ambientSoundType: 'festive_shehnai',
    cameraPreset: {
      pos: [0.0, 1.75, 3.0],
      target: [0.0, 1.2, -0.8]
    },
    cameraPresets: {
      overview: { pos: [0.0, 1.75, 3.0], target: [0.0, 1.2, -0.8], label: 'Festive Courtyard' },
      mandap: { pos: [0.0, 1.45, 0.6], target: [0.0, 1.35, -1.2], label: 'Decorated Mandap' },
      diya_row: { pos: [1.2, 1.2, 0.7], target: [1.3, 0.8, -0.4], label: 'Row of Brass Diyas' },
      photo_easel: { pos: [-1.4, 1.5, 0.8], target: [-1.8, 1.4, -0.5], label: 'Wedding Portrait Easel' }
    },
    connectedActivity: {
      id: 'faces-family-recall',
      name: 'Faces & Family Recall',
      nameHi: 'चेहरे और पारिवारिक पहचान',
      nameAs: 'চিনাকি মুখ আৰু পৰিয়ালৰ সোঁৱৰণি',
      route: '/patient/games/faces-family-recall',
      description: 'Revisit familiar relatives and festive moments from wedding photographs.'
    },
    hotspots: [
      { id: 'marigold_toran', name: 'Fresh Marigold Garland', action: 'touch_flowers', hint: 'Fragrant orange & yellow blossoms' },
      { id: 'ceremonial_diya', name: 'Grand Brass Samai Lamp', action: 'admire_flame', hint: 'Warm five-wick auspicious brass lamp' },
      { id: 'wedding_album', name: 'Cherished Family Album', action: 'open_faces_game', hint: 'Photographs of loved ones across generations' }
    ]
  },
  {
    id: 'garden',
    name: 'Nature Garden',
    nameHi: 'प्रकृति उद्यान',
    nameAs: 'প্ৰকৃতিৰ ফুলনি',
    tagline: 'Blooming flowers, gentle wind & soothing stone benches',
    taglineHi: 'खिलते हुए फूल, पक्षियों की चहचहाहट और सुकून भरा कोना',
    taglineAs: 'ফুলি থকা ফুল, চৰাইৰ মাতি আৰু শান্ত জিৰণি চুক',
    category: 'nature',
    icon: 'Flower2',
    defaultAtmosphere: 'morning',
    ambientSoundType: 'garden_flow',
    cameraPreset: {
      pos: [0.0, 1.7, 3.1],
      target: [0.0, 1.1, -1.0]
    },
    cameraPresets: {
      overview: { pos: [0.0, 1.7, 3.1], target: [0.0, 1.1, -1.0], label: 'Garden Path' },
      bench: { pos: [1.2, 1.3, 0.6], target: [1.5, 1.0, -0.6], label: 'Stone Garden Bench' },
      pond: { pos: [-1.0, 1.15, 0.5], target: [-1.3, 0.7, -0.8], label: 'Lotus Basin' },
      flowers: { pos: [0.0, 1.25, 0.2], target: [0.0, 0.8, -1.8], label: 'Orchid & Hibiscus Beds' }
    },
    connectedActivity: {
      id: 'odd-one-out',
      name: 'Odd One Out (Nature)',
      nameHi: 'विषम की पहचान (प्रकृति)',
      nameAs: 'অমিলটো বাছক (প্ৰকৃতি)',
      route: '/patient/games/odd-one-out',
      description: 'Spot different blossoms, leaves and birds in a calm, pressure-free game.'
    },
    hotspots: [
      { id: 'lotus_basin', name: 'Carved Stone Lotus Basin', action: 'ripple_water', hint: 'Water with floating pink lotus petals' },
      { id: 'garden_bench', name: 'Carved Stone Bench', action: 'rest_awhile', hint: 'A quiet place to sit under the morning sun' },
      { id: 'foxtail_orchid', name: 'Kopou Phool (Foxtail Orchid)', action: 'admire_orchid', hint: 'Beloved regional purple blossom of Assam' }
    ]
  }
];

export function getEnvironmentById(id) {
  return ENVIRONMENTS.find(e => e.id === id) || ENVIRONMENTS[0];
}
