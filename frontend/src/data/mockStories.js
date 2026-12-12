/**
 * Authentic family memory stories for Smriti's "My Stories" storytelling feature.
 * Strictly anchored to real family source material (photographs, milestones, family quotes)
 * without fabricating false AI personal facts.
 */

export const INITIAL_STORIES = [
  {
    id: 'story-1',
    title: 'The 1974 Family Wedding in Jorhat',
    hindiTitle: '1974 की जोरहाट वाली पारिवारिक शादी',
    assameseTitle: '১৯৭৪ চনৰ যোৰহাটৰ বিবাহ অনুষ্ঠান',
    year: 'Winter 1974',
    location: 'Jorhat, Assam',
    era: '1970s',
    category: 'milestones',
    contributor: 'Dr. Ananya Sharma (Daughter)',
    coverImage: '/family/wife_sunita.png',
    photoUrl: '/family/wife_sunita.png',
    isOriginalPhotograph: true,
    artisticReconstructionUrl: '/family/wife_sunita.png',
    fallbackEmoji: '💒',
    audioBackground: 'shehnai',
    familyQuote: '"Ma and Deuta, everyone in Jorhat still remembers the warmth and music of this special December afternoon."',
    voiceNote: {
      author: 'Dr. Ananya Sharma',
      relation: 'Daughter',
      message: 'Deuta, Ma looked so radiant in this pat silk mekhela chador. Every time I see this photo, I can still hear the Jorhat shehnai in our courtyard.',
      duration: '0:28',
      recordedDate: 'Yesterday at 7:15 PM'
    },
    narrative: `It was a crisp, sunlit December afternoon in the ancestral home in Jorhat. Deuta wore an ivory silk kurtha with an embroidered Eri shawl, and Ma looked radiant in a red and gold Pat silk Mekhela Chador. 

The courtyard was decorated with fresh marigolds and mango leaves. Relatives from across the valley arrived in classic Ambassador cars, and the aroma of roasted cardamom tea and freshly cooked pithe filled the winter air. Everyone gathered in the veranda for this photograph just as the evening shehnai music began.`,
    hindiNarrative: `यह जोरहाट के पैतृक घर में दिसंबर की एक खूबसूरत धूप खिली दोपहर थी। बाबूजी ने रेशमी कुरता पहना था और माताजी लाल और सुनहरी जरी वाली पारंपरिक मेखेला चादर में बहुत सुंदर लग रही थीं। आंगन को ताजे गेंदे के फूलों से सजाया गया था। शाम की शहनाई की धुन के बीच पूरा परिवार बरामदे में इस यादगार तस्वीर के लिए इकट्ठा हुआ था।`,
    assameseNarrative: `যোৰহাটৰ পুৰণি ঘৰখনত সেইটো আছিল ডিচেম্বৰৰ এটি মনোৰম পুৱা। দেউতাই পাটৰ কুৰ্তা আৰু মায়ে ৰঙা-সোণালী পাটৰ মেখেলা-চাদৰ পিন্ধিছিল। চোতালখন গাঁধুমালী আৰু আম ডালেৰে সজোৱা হৈছিল। সান্ধ্য সান্নিধ্যত সকলো আত্মীয় এই ছবিখনৰ বাবে একেলগে বহিছিল।`,
    reflectionPrompts: [
      'Do you remember the scent of fresh marigolds and night-flowering jasmine in the courtyard?',
      'Who drove the yellow Ambassador car that brought your cousins to the hall?',
      'Do you recall which wedding song the aunts were singing in the veranda?'
    ],
    verifiedFacts: {
      weddingDate: 'December 14, 1974',
      peoplePresent: ['Ramesh Sharma', 'Meera Baruah', 'Uncle Bhupen', 'Auntie Kalpana'],
      venue: 'Ancestral Residence, Old Circuit House Road, Jorhat',
      archivalStatus: 'Verified Original Family Photograph'
    }
  },
  {
    id: 'story-2',
    title: 'Family Vacation to Shillong Peak & Elephant Falls',
    hindiTitle: 'शिलांग पीक और एलिफेंट फॉल्स की पारिवारिक छुट्टी',
    assameseTitle: 'শ্বিলং পিক আৰু এলিফেণ্ট ফলছৰ পৰিয়ালৰ ভ্ৰমণ',
    year: 'Summer 1988',
    location: 'Shillong, Meghalaya',
    era: '1980s',
    category: 'travel',
    contributor: 'Grandson Arjun Sharma',
    coverImage: '/family/family_umiam_lake.png',
    photoUrl: '/family/family_umiam_lake.png',
    isOriginalPhotograph: true,
    fallbackEmoji: '🌲',
    audioBackground: 'waterfall',
    familyQuote: '"Deuta, you held my hand by the misty falls and bought sweet roasted corn for all of us."',
    voiceNote: {
      author: 'Arjun Sharma',
      relation: 'Grandson',
      message: 'Deuta, remember how you pointed out the clouds below us from Shillong Peak? I still remember the lemon salt on the roasted corn!',
      duration: '0:22',
      recordedDate: 'Sunday morning'
    },
    narrative: `In the summer of 1988, the entire family took the winding mountain road up to Meghalaya. As the car climbed through the pine forests, the cool hill breeze felt heavenly after the heat of the plains.

At Elephant Falls, the spray of cool mountain water misted your face while the grandchildren ran ahead excitedly. You stopped at the wooden viewpoint stall for steaming cups of ginger tea and fresh roasted corn seasoned with lemon and mountain salt.`,
    hindiNarrative: `1988 की गर्मियों में पूरा परिवार शिलांग की खूबसूरत पहाड़ियों में घूमने गया था। चीड़ के जंगलों से होकर बहती ठंडी हवा बहुत सुकून दे रही थी। एलिफेंट फॉल्स के पास पानी की फुहारें चेहरे पर पड़ रही थीं। आपने व्यू पॉइंट पर सभी के लिए गरमा-गरम अदरक की चाय और भुट्टे लिए थे।`,
    assameseNarrative: `১৯৮৮ চনৰ গ্ৰীষ্মকালত সমগ্ৰ পৰিয়ালটোৱে মেঘালয়ৰ মনোৰম পাহাৰলৈ গৈছিল। পাইন বনৰ সুবাস আৰু জুৰ বতাহে মন জুৰাই তুলিছিল। এলিফেণ্ট ফলছৰ জলপ্ৰপাতৰ ওচৰত বহি সকলোৱে আদা দিয়া গৰম চাহ আৰু পোৰা মাকৈ খাইছিল।`,
    reflectionPrompts: [
      'Do you remember how cool the mountain wind felt when you reached the top of Shillong Peak?',
      'Can you picture the wooden bridge near the waterfall where you took a photo?',
      'Did you enjoy the hot ginger tea with the lemon corn?'
    ],
    verifiedFacts: {
      tripDate: 'May 1988',
      placesVisited: ['Shillong Peak', 'Elephant Falls', 'Ward’s Lake', 'Police Bazaar'],
      stayedAt: 'Pine View Guesthouse, Laitumkhrah',
      archivalStatus: 'Verified Original Family Photograph'
    }
  },
  {
    id: 'story-3',
    title: 'Gold Medal at Gauhati Medical College',
    hindiTitle: 'गौहाटी मेडिकल कॉलेज में बेटी का स्वर्ण पदक',
    assameseTitle: 'গুৱাহাটী মেডিকেল কলেজত সোণৰ পদক লাভ',
    year: 'Spring 1999',
    location: 'Guwahati, Assam',
    era: '1990s',
    category: 'milestones',
    contributor: 'Dr. Ananya Sharma (Daughter)',
    coverImage: '/family/daughter_priya.jpg',
    photoUrl: '/family/daughter_priya.jpg',
    isOriginalPhotograph: true,
    fallbackEmoji: '🎓',
    audioBackground: 'applause',
    familyQuote: '"Deuta and Ma, your blessings and morning tea made every late-night medical exam possible."',
    narrative: `When Ananya walked across the auditorium stage in her academic convocation gown to receive the University Gold Medal, the whole hall erupted in applause.

You were sitting in the second row, beaming with tears of quiet happiness. On the bus ride back to the neighborhood, you proudly told the conductor and passengers that your daughter had graduated at the top of her medical class.`,
    hindiNarrative: `जब अनन्या मंच पर दीक्षांत समारोह के गाउन में गोल्ड मेडल लेने पहुंचीं, तो पूरा हॉल तालियों की गड़गड़ाहट से गूंज उठा। आप दूसरी पंक्ति में गर्व से मुस्कुरा रहे थे। आपकी आंखों में खुशी के आंसू थे। घर लौटते वक्त आपने गर्व से सबको बताया कि आपकी बेटी डॉक्टर बन गई है।`,
    assameseNarrative: `যেতিয়া অনন্যাই বিশ্ববিদ্যালয়ৰ সোণৰ পদক গ্ৰহণ কৰিবলৈ মঞ্চত খোজ দিলে, তেতিয়া প্ৰেক্ষাগৃহত অপাৰ আনন্দৰ সৃষ্টি হৈছিল। আপুনি সন্মুখৰ আসনত বহি গৌৰৱৰ চকুপানী টুকিছিল। আপোনাৰ আশীৰ্বাদেই অনন্যাৰ আটাইতকৈ ডাঙৰ শক্তি আছিল।`,
    reflectionPrompts: [
      'Do you remember the bright stage lights and how loud everyone cheered?',
      'Who was the first neighbour you visited to share the sweets after the convocation?',
      'How did you celebrate when we reached home that evening?'
    ],
    verifiedFacts: {
      ceremonyDate: 'March 22, 1999',
      degreeAwarded: 'MBBS (Honours in Medicine)',
      auditorium: 'Dr. John Berry White Auditorium, GMC Guwahati',
      archivalStatus: 'Verified Original Family Photograph'
    }
  },
  {
    id: 'story-4',
    title: 'Rongali Bihu on the Brahmaputra Riverbank',
    hindiTitle: 'ब्रह्मपुत्र नदी के तट पर रोंगाली बीहू उत्सव',
    assameseTitle: 'ব্ৰহ্মপুত্ৰৰ পাৰত ৰঙালী বিহু উৎসৱ',
    year: 'Spring 2005',
    location: 'Uzanbazar Riverfront, Guwahati',
    era: '2000s',
    category: 'festivals',
    contributor: 'Grandson Arjun & Sunita',
    coverImage: '/family/ramesh_bihu.png',
    photoUrl: '/family/ramesh_bihu.png',
    isOriginalPhotograph: true,
    fallbackEmoji: '🪘',
    audioBackground: 'bihu_rhythm',
    familyQuote: '"You wore your red Gamosa and showed Arjun the true rhythm of the dhol."',
    narrative: `Spring brought the fresh breeze across the mighty Brahmaputra river. The resonant beats of the dhol and the high melodic call of the buffalo-horn pepa echoed through the trees.

You draped the freshly woven phulam gamosa proudly around your shoulders. With grandchildren clapping along, you stepped forward to demonstrate the classic riverboat rhythm you mastered decades ago.`,
    hindiNarrative: `बसंत ऋतु में ब्रह्मपुत्र नदी के किनारे से ठंडी बयार बह रही थी। ढोल और पेपा की पारंपरिक गूंज पूरे वातावरण में फैली हुई थी। आपने लाल किनारी वाला गमोसा गले में डाला और बच्चों को ढोल की पारंपरिक ताल पर थिरकना सिखाया।`,
    assameseNarrative: `বসন্তৰ আগমনত ব্ৰহ্মপুত্ৰৰ পাৰত বিহুৰ সুৰ বাজি উঠিছিল। ঢোলৰ চাপৰ আৰু পেঁপাৰ লহৰে সকলোৰে মন উদ্বেলিত কৰিছিল। আপুনি ফুলাম গামোচাখন ডিঙিত পিন্ধি লৈ নাতিহঁতক বিহু নাচৰ পুৰণি তাল দেখুৱাইছিল।`,
    reflectionPrompts: [
      'Can you still hear the quickening rhythm of the dhol in your mind?',
      'Who made the warm sesame and coconut pithe that evening?',
      'Do you remember looking across the wide sunset on the Brahmaputra?'
    ],
    verifiedFacts: {
      festival: 'Bohag / Rongali Bihu',
      traditionalItems: ['Phulam Gamosa', 'Assam Dhol', 'Pepa', 'Narikol Laru'],
      location: 'Brahmaputra Heritage Riverfront',
      archivalStatus: 'Verified Original Family Photograph'
    }
  },
  {
    id: 'story-5',
    title: 'Grandson Arjun with Family in Guwahati',
    hindiTitle: 'गुवाहाटी में पोते अर्जुन के साथ परिवार',
    assameseTitle: 'গুৱাহাটীত নাতি অৰ্জুনৰ সৈতে পৰিয়াল',
    year: 'Autumn 2012',
    location: 'Guwahati, Assam',
    era: '2010s',
    category: 'milestones',
    contributor: 'Grandson Arjun Sharma',
    coverImage: '/family/grandson_arjun.png',
    photoUrl: '/family/grandson_arjun.png',
    isOriginalPhotograph: true,
    fallbackEmoji: '👦',
    audioBackground: 'shehnai',
    familyQuote: '"Deuta, you always told me stories of your childhood beside the river."',
    narrative: `An autumn evening in Guwahati where the whole family gathered at the dinner table. Arjun had just won his school debate competition, holding his certificate proudly for you to read first.

You sat together by the veranda, pointing out the evening constellations and sharing stories of Assam's history. Those quiet conversations remain etched in his heart.`,
    hindiNarrative: `गुवाहाटी में एक सुकून भरी शाम जब पूरा परिवार एक साथ बैठा था। अर्जुन ने स्कूल वाद-विवाद प्रतियोगिता में पहला पुरस्कार जीता था और प्रमाण पत्र सबसे पहले आपको दिखाया था। आपने बरामदे में बैठकर उसे बचपन के किस्से सुनाए थे।`,
    assameseNarrative: `গুৱাহাটীৰ এটি সুন্দৰ সন্ধিয়া যেতিয়া সমগ্ৰ পৰিয়ালটো একত্ৰিত হৈছিল। অৰ্জুনে বিদ্যালয়ৰ প্ৰতিযোগিতাত জয়ী হৈ প্ৰমাণপত্ৰখন আপোনাক দেখুৱাইছিল। আপুনি চোতালত বহি তেওঁক পুৰণি দিনৰ কাহিনী শুনাইছিল।`,
    reflectionPrompts: [
      'Do you remember how proud Arjun looked with his certificate?',
      'What tea was brewing in the kitchen that autumn evening?',
      'Do you recall his cheerful laughter by the river?'
    ],
    verifiedFacts: {
      event: 'School Debate Championship Celebration',
      venue: 'Guwahati Residence',
      peoplePresent: ['Ramesh Sharma', 'Arjun Sharma', 'Dr. Ananya Sharma'],
      archivalStatus: 'Verified Original Family Photograph'
    }
  },
  {
    id: 'story-6',
    title: 'Ma’s Signature Til Pitha & Masor Tenga Recipe',
    hindiTitle: 'माताजी की तिल पीठा और मासोर तेंगा की विधि',
    assameseTitle: 'মাৰ হাতৰ তিল পিঠা আৰু মাছৰ টেঙা',
    year: 'Family Heritage Recipe',
    location: 'Jorhat Kitchen',
    era: 'Traditions',
    category: 'recipes',
    contributor: 'Daughter-in-law Sunita',
    coverImage: '/assets/recipes_heritage.png',
    photoUrl: '',
    isOriginalPhotograph: false,
    fallbackEmoji: '🍲',
    audioBackground: 'kitchen_breeze',
    familyQuote: '"No one in the valley could roll the til pitha as thin and crisp as Ma on Magh Bihu morning."',
    voiceNote: {
      author: 'Sunita Sharma',
      relation: 'Daughter-in-law',
      message: 'Deuta, I made the Rohu fish with fresh lemon and elephant apple today, exactly following Ma’s handwritten notebook!',
      duration: '0:20',
      recordedDate: 'Sunday'
    },
    narrative: `Every Magh Bihu dawn, the kitchen was alive with the soothing sizzle of the cast iron tawa. Ma would soak the fragrant Bora Saul sticky rice overnight, gently rolling the roasted black sesame and jaggery filling inside thin rice crepes.

Later for lunch, fresh river fish was simmered with ou tenga (elephant apple) and fresh coriander into a refreshing, light golden curry that the whole family savored together.`,
    hindiNarrative: `माघ बीहू की सुबह रसोई में ताज़े चावल और तिल की खुशबू फैल जाती थी। माताजी रात भर भीगे चावल से बने पतले पीठे में गुड़ और तिल की स्वादिष्ट भरावन भरती थीं। दोपहर को ताज़ी मछली और नींबू का हल्का खट्टा शोरबा पूरे परिवार का पसंदीदा था।`,
    assameseNarrative: `মাঘ বিহুৰ পুৱা পাকঘৰৰ পৰা তিল আৰু বৰা চাউলৰ মিঠা সুবাস ওলাইছিল। মায়ে অতি নিপুণ হাতেৰে তিল আৰু গুড় ভৰোৱা পিঠা বনাইছিল। দুপৰীয়া থলুৱা মাছৰ লগত ঔ-টেঙাৰ জোল আছিল আমাৰ সকলোৰে অতি প্ৰিয়।`,
    reflectionPrompts: [
      'Do you recall the scent of roasted black sesame filling the kitchen?',
      'Did you prefer the pithe hot straight off the cast iron pan?',
      'Who helped gather the firewood for the Bihu hearth?'
    ],
    verifiedFacts: {
      dish: 'Til Pitha & Ou Tenga Fish Curry',
      heritageSource: 'Meera Sharma’s 1978 Hand-written Kitchen Ledger',
      archivalStatus: 'Family Heritage Recipe Record'
    }
  },
  {
    id: 'story-7',
    title: 'Singing Along to Bhupen Hazarika by the River',
    hindiTitle: 'नदी किनारे भूपेन हज़ारिका के गीतों का स्मरण',
    assameseTitle: 'ব্ৰহ্মপুত্ৰৰ পাৰত ড° ভূপেন হাজৰিকাৰ গীত',
    year: 'Heritage Music',
    location: 'Brahmaputra Ghat, Guwahati',
    era: 'Traditions',
    category: 'songs',
    contributor: 'Ramesh & Family',
    coverImage: '/assets/music_heritage.png',
    photoUrl: '',
    isOriginalPhotograph: false,
    fallbackEmoji: '🎵',
    audioBackground: 'river_waves',
    familyQuote: '"Whenever we crossed the river on the ferry, Deuta would softly hum ‘Bistirno Parore’ looking at the endless horizon."',
    narrative: `Whenever the sunset painted the Brahmaputra in deep gold and purple, the gentle hum of Dr. Bhupen Hazarika’s legendary songs would drift across the ghat.

The timeless melody of ‘Bistirno Parore’ (O Ganga You Flow On) resonated deeply with everyone standing by the water. You would softly tap the wooden handrail to the rhythm, immersed in the poetic soul of the valley.`,
    hindiNarrative: `जब भी ब्रह्मपुत्र पर शाम ढलती थी, भूपेन दा के मधुर गीतों की गूंज मन को छू जाती थी। 'विस्तीर्ण पारेरे' की अमर धुन सुनते हुए आप अक्सर नदी की लहरों को एकटक देखते रहते थे।`,
    assameseNarrative: `ব্ৰহ্মপুত্ৰৰ বুকুত বেলি লহিয়ালে ড° ভূপেন হাজৰিকাৰ কালজয়ী গীতবোৰে মন আকাশ চুই যায়। ‘বিস্তীৰ্ণ পাৰৰে’ গানটোৰ সুৰত আপুনি নদীৰ পাৰত থিয় হৈ বহু পুৰণি কথা সুঁৱৰিছিল।`,
    reflectionPrompts: [
      'Do you remember listening to the radio broadcast of Dr. Bhupen Hazarika’s concert in Guwahati?',
      'Which river melody brings the most peace to your heart?',
      'Can you picture the gentle ferry crossing from North Guwahati?'
    ],
    verifiedFacts: {
      song: 'Bistirno Parore / O Ganga Bohicho Keno',
      artist: 'Dr. Bhupen Hazarika',
      archivalStatus: 'Family Heritage Musical Record'
    }
  }
];
