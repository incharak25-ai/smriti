import 'package:flutter/material.dart';

/// Representation of a Cognitive Stimulation Therapy (CST) Game in Smriti
class CognitiveGameModel {
  final String id;
  final String title;
  final String hindiTitle;
  final String category;
  final String hindiCategory;
  final String duration;
  final String difficulty;
  final IconData icon;
  final String description;
  final String hindiDescription;
  final String benefits;
  final String hindiBenefits;
  final String environmentId;
  final String environmentName;
  final bool isComingSoon;
  final String? badge;

  const CognitiveGameModel({
    required this.id,
    required this.title,
    required this.hindiTitle,
    required this.category,
    required this.hindiCategory,
    required this.duration,
    required this.difficulty,
    required this.icon,
    required this.description,
    required this.hindiDescription,
    required this.benefits,
    required this.hindiBenefits,
    required this.environmentId,
    required this.environmentName,
    this.isComingSoon = false,
    this.badge,
  });
}

/// Catalog of all clinical cognitive games for Smriti
class CognitiveGamesCatalog {
  static const List<CognitiveGameModel> allGames = [
    CognitiveGameModel(
      id: 'market-day-basket',
      title: 'Market Day Basket',
      hindiTitle: 'दैनिक बाज़ार टोकरी',
      category: 'Pattern & Math',
      hindiCategory: 'पैटर्न और गणित अभ्यास',
      duration: '3 Mins',
      difficulty: 'Adaptive (3-7 items)',
      icon: Icons.shopping_basket_rounded,
      description: 'Pick North-East fresh produce and solve simple bazaar shopping calculations in a lively village market!',
      hindiDescription: 'उत्तर-पूर्व की ताज़ा सब्जियां और फल चुनें और बाज़ार का सरल गणित हल करें!',
      benefits: 'Stimulates executive pattern recognition, working memory, and arithmetic recall.',
      hindiBenefits: 'पैटर्न पहचान, स्मृति और दैनिक गणितीय गणना को सक्रिय करता है।',
      environmentId: 'local_market',
      environmentName: 'Local Market',
      badge: 'Play Now',
    ),
    CognitiveGameModel(
      id: 'daily-routine-sequencer',
      title: 'Daily Routine Sequencer',
      hindiTitle: 'दैनिक दिनचर्या क्रम',
      category: 'Sequence & Routine',
      hindiCategory: 'दिनचर्या और क्रम अभ्यास',
      duration: '3 Mins',
      difficulty: 'Adaptive (3-6 steps)',
      icon: Icons.schedule_rounded,
      description: 'Arrange daily living routines in chronological order from morning tea to night sleep!',
      hindiDescription: 'सुबह की चाय से लेकर रात की नींद तक अपनी दिनचर्या को सही समय क्रम में लगाएं!',
      benefits: 'Strengthens temporal orientation, daily living routine memory, and chronological sequencing.',
      hindiBenefits: 'समय की पहचान, दैनिक कार्यों की स्मृति और सही क्रमबद्धता को मजबूत करता है।',
      environmentId: 'home',
      environmentName: 'Familiar Home',
      badge: 'Play Now',
    ),
    CognitiveGameModel(
      id: 'faces-family-recall',
      title: 'Faces & Family Recall',
      hindiTitle: 'चेहरे और पारिवारिक यादें',
      category: 'Faces & Family',
      hindiCategory: 'पारिवारिक चेहरे और रिश्ते',
      duration: '3 Mins',
      difficulty: 'Adaptive (3-6 options)',
      icon: Icons.people_alt_rounded,
      description: 'Recognize beloved family members, grandchildren, and friends through cherished photos!',
      hindiDescription: 'प्यारी तस्वीरों के माध्यम से अपने बच्चों, पोते-पोतियों और परिवार को पहचानें!',
      benefits: 'Stimulates facial recognition, emotional memory, and relationship orientation.',
      hindiBenefits: 'चेहरे की पहचान, भावनात्मक स्मृति और पारिवारिक संबंधों को सुदृढ़ करता है।',
      environmentId: 'celebration',
      environmentName: 'Family Celebration',
      badge: 'Play Now',
    ),
    CognitiveGameModel(
      id: 'sound-rhythm-match',
      title: 'Sound & Rhythm Match',
      hindiTitle: 'ध्वनि और ढोल ताल मिलान',
      category: 'Sound & Rhythm',
      hindiCategory: 'ध्वनि और संगीत ताल',
      duration: '3 Mins',
      difficulty: 'Adaptive (3-6 beats)',
      icon: Icons.music_note_rounded,
      description: 'Listen to traditional Bihu dhol beats, watch rhythmic patterns, and tap along in sequence!',
      hindiDescription: 'पारंपरिक बिहू ढोल की थाप सुनें, ताल का क्रम याद रखें और उसी क्रम में ढोल बजाएं!',
      benefits: 'Strengthens auditory processing speed, working memory, and rhythmic coordination.',
      hindiBenefits: 'ध्वनि प्रसंस्करण गति, कार्यशील स्मृति और लयबद्ध समन्वय को बढ़ाता है।',
      environmentId: 'riverside',
      environmentName: 'Riverside',
      badge: 'Play Now',
    ),
    CognitiveGameModel(
      id: 'odd-one-out',
      title: 'Odd One Out Pattern Match',
      hindiTitle: 'अलग वस्तु पहचानें (Odd One Out)',
      category: 'Visual Discrimination',
      hindiCategory: 'दृश्य एकाग्रता और भेद',
      duration: '3 Mins',
      difficulty: 'Adaptive (3-6 tiles)',
      icon: Icons.remove_red_eye_rounded,
      description: 'Spot the single unique cultural item that does not match the rest of the collection!',
      hindiDescription: 'बाकी सभी से अलग और अनोखी वस्तु को ध्यान से देखें और उस पर टैप करें!',
      benefits: 'Sharpens visual focus, categorization skills, and fine attention to detail.',
      hindiBenefits: 'दृश्य एकाग्रता, वर्गीकरण कौशल और बारीकियों पर ध्यान केंद्रित करने में मदद करता है।',
      environmentId: 'garden',
      environmentName: 'Nature Garden',
      badge: 'Play Now',
    ),
    // Roadmap games
    CognitiveGameModel(
      id: 'village-path-navigator',
      title: 'Village Path Navigator',
      hindiTitle: 'गाँव का रास्ता खोजें',
      category: 'Spatial & Navigation',
      hindiCategory: 'स्थानिक और दिशा ज्ञान',
      duration: '3 Mins',
      difficulty: 'Adaptive',
      icon: Icons.navigation_rounded,
      description: 'Help the character find their way back home through familiar Assam village landmarks.',
      hindiDescription: 'असम के परिचित ग्रामीण स्थलों और रास्तों के माध्यम से घर लौटने का सही रास्ता चुनें।',
      benefits: 'Enhances spatial orientation, landmark recognition, and mental mapping skills.',
      hindiBenefits: 'स्थानिक अभिविन्यास, ऐतिहासिक स्थल स्मृति और मानसिक मानचित्रण कौशल को बढ़ाता है।',
      environmentId: 'assamese_village',
      environmentName: 'Assam Village',
      isComingSoon: true,
      badge: 'Coming Soon',
    ),
    CognitiveGameModel(
      id: 'spice-herb-sorter',
      title: 'Spice & Herb Sorter',
      hindiTitle: 'मसाले और जड़ी-बूटी छंटाई',
      category: 'Pattern & Math',
      hindiCategory: 'पैटर्न और गणित अभ्यास',
      duration: '3 Mins',
      difficulty: 'Adaptive',
      icon: Icons.spa_rounded,
      description: 'Group fragrant traditional herbs, ginger roots, and bay leaves into correct brass urli bowls.',
      hindiDescription: 'सुगंधित पारंपरिक जड़ी-बूटियों, अदरक और तेजपत्ते को सही पीतल के बर्तनों में क्रमबद्ध करें।',
      benefits: 'Strengthens tactile category recall and association logic.',
      hindiBenefits: 'वर्गीकरण कौशल और स्मृति साहचर्य को बढ़ावा देता है।',
      environmentId: 'home',
      environmentName: 'Familiar Home',
      isComingSoon: true,
      badge: 'Coming Soon',
    ),
  ];
}
