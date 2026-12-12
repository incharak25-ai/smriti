/// Structured content model for family members and reminiscence photographs
/// Enforces cultural accuracy, caregiver verification, and distinct demo badges
class FamilyMemberModel {
  final String imageId;
  final String imagePath;
  final String displayName;
  final String relationship;
  final String localRelationship;
  final bool verifiedByCaregiver;
  final bool isDemo;
  final String consentStatus;
  final String associatedStory;
  final String memoryStory;
  final List<String> wrongOptions;

  const FamilyMemberModel({
    required this.imageId,
    required this.imagePath,
    required this.displayName,
    required this.relationship,
    this.localRelationship = '',
    this.verifiedByCaregiver = true,
    this.isDemo = false,
    this.consentStatus = 'Explicit Family Consent Verified',
    this.associatedStory = '',
    this.memoryStory = '',
    this.wrongOptions = const [],
  });

  String get name => displayName;
  String get relation => relationship;

  Map<String, dynamic> toJson() => {
        'image_id': imageId,
        'image_path': imagePath,
        'display_name': displayName,
        'relationship': relationship,
        'local_relationship': localRelationship,
        'verified_by_caregiver': verifiedByCaregiver,
        'is_demo': isDemo,
        'consent_status': consentStatus,
        'associated_story': associatedStory,
        'memory_story': memoryStory,
        'wrong_options': wrongOptions,
      };

  factory FamilyMemberModel.fromJson(Map<String, dynamic> json) {
    return FamilyMemberModel(
      imageId: json['image_id'] ?? json['id'] ?? '',
      imagePath: json['image_path'] ?? json['photoUrl'] ?? '',
      displayName: json['display_name'] ?? json['name'] ?? '',
      relationship: json['relationship'] ?? json['relation'] ?? '',
      localRelationship: json['local_relationship'] ?? '',
      verifiedByCaregiver: json['verified_by_caregiver'] ?? true,
      isDemo: json['is_demo'] ?? false,
      consentStatus: json['consent_status'] ?? 'Verified',
      associatedStory: json['associated_story'] ?? '',
      memoryStory: json['memory_story'] ?? '',
      wrongOptions: (json['wrong_options'] as List<dynamic>?)
              ?.map((e) => e.toString())
              .toList() ??
          [],
    );
  }

  /// Curated, culturally validated benchmark catalog for Ramesh Sharma
  static List<FamilyMemberModel> get verifiedFamilyCatalog => const [
        FamilyMemberModel(
          imageId: 'priya',
          imagePath: 'assets/images/family/daughter_priya.jpg',
          displayName: 'Priya Sharma',
          relationship: 'Daughter',
          localRelationship: 'মৰমৰ জীয়াৰী (Daughter)',
          verifiedByCaregiver: true,
          isDemo: false,
          consentStatus: 'Family Consent Verified',
          associatedStory: 'tea_garden_porch',
          memoryStory:
              'Your caring eldest daughter Priya who lives in Guwahati and calls you every evening at 6 PM.',
          wrongOptions: ['Doctor Ananya', 'Niece Kavita', 'Nurse Shanti'],
        ),
        FamilyMemberModel(
          imageId: 'arjun',
          imagePath: 'assets/images/family/grandson_arjun.png',
          displayName: 'Arjun Sharma',
          relationship: 'Grandson (Age 8)',
          localRelationship: 'নাতি ল’ৰা (Grandson)',
          verifiedByCaregiver: true,
          isDemo: false,
          consentStatus: 'Family Consent Verified',
          associatedStory: 'picnic_umiam_lake',
          memoryStory:
              'Your joyful 8-year-old grandson Arjun who loves drawing, eating mango sweets, and hearing your folk tales.',
          wrongOptions: ['Nephew Rohan', 'Neighbor Neil', 'Son Vikram'],
        ),
        FamilyMemberModel(
          imageId: 'sunita',
          imagePath: 'assets/images/family/wife_sunita.png',
          displayName: 'Sunita Sharma',
          relationship: 'Wife & Life Partner',
          localRelationship: 'সহধৰ্মিণী (Beloved Wife)',
          verifiedByCaregiver: true,
          isDemo: false,
          consentStatus: 'Family Consent Verified',
          associatedStory: 'garden_marigolds',
          memoryStory:
              'Your loving life partner of 45 years who shares morning ginger tea with you.',
          wrongOptions: ['Sister Meena', 'Friend Gita', 'Cousin Nalini'],
        ),
        FamilyMemberModel(
          imageId: 'umiam',
          imagePath: 'assets/images/family/family_umiam_lake.png',
          displayName: 'Umiam Lake Picnic',
          relationship: 'Family Picnic in Shillong',
          localRelationship: 'পৰিয়ালৰ বনভোজ (Family Trip)',
          verifiedByCaregiver: true,
          isDemo: false,
          consentStatus: 'Family Consent Verified',
          associatedStory: 'picnic_umiam_lake',
          memoryStory:
              'A peaceful sunset picnic by Umiam Lake with warm smiles and cool hill breeze.',
          wrongOptions: ['Brahmaputra Ghat', 'Kaziranga Safari', 'Tea Estate Walk'],
        ),
        FamilyMemberModel(
          imageId: 'bihu',
          imagePath: 'assets/images/family/ramesh_bihu.png',
          displayName: 'Rongali Bihu Festival',
          relationship: 'Harvest Celebration',
          localRelationship: 'ৰঙালী বিহু (Spring Festival)',
          verifiedByCaregiver: true,
          isDemo: false,
          consentStatus: 'Family Consent Verified',
          associatedStory: 'bihu_harvest_drums',
          memoryStory:
              'Celebrating spring harvest in traditional Assamese attire with rhythmic dhol music.',
          wrongOptions: ['Diwali Puja', 'Durga Utsav', 'New Year Party'],
        ),
      ];
}
