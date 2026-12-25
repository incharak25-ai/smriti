/// Centralized API Endpoints for Smriti
class ApiEndpoints {
  ApiEndpoints._();

  // Health
  static const String health = '/health';

  // Authentication
  static const String authPatientSignup = '/auth/patient/signup';
  static const String authPatientLogin = '/auth/patient/login';
  static const String authMe = '/auth/me';
  static const String authPreferences = '/auth/preferences';
  static const String patientLogin = '/patients/login';
  static const String patientBiometricLogin = '/patients/biometric-login';
  static const String caregiverLogin = '/caregivers/login';
  static const String caregiverRegister = '/caregivers/signup';
  static const String caregiverGoogleLogin = '/caregivers/google-login';

  // Patient Resources
  static const String patients = '/patients';
  static String patientById(String id) => '/patients/$id';
  static String patientReminders(String id) => '/patients/$id/reminders';
  static String patientPhotos(String id) => '/patients/$id/photos';
  static String patientChat(String id) => '/patients/$id/chat';

  // Structured Long-Term Memory System (Phases 3-8)
  static const String memories = '/memories';
  static const String memoriesSearch = '/memories/search';
  static String memoryById(String id) => '/memories/$id';
  static String memoryConfirm(String id) => '/memories/$id/confirm';
  static String memoryShare(String id) => '/memories/$id/share';
  static const String persons = '/persons';
  static const String personsMerge = '/persons/merge';
  static const String personsConfirmIdentity = '/persons/confirm-identity';
  static const String personsRecognizeFace = '/persons/recognize-face';
  static String personById(String id) => '/persons/$id';
  static String personEnrollFace(String id) => '/persons/$id/enroll-face';
  static String personFace(String id) => '/persons/$id/face';
  static const String conversations = '/conversations';
  static String conversationById(String id) => '/conversations/$id';
  static String conversationConfirmPerson(String id) => '/conversations/$id/confirm-person';
  static const String summaries = '/summaries';
  static const String summariesGenerate = '/summaries/generate';
  static const String saathiAsk = '/saathi/ask';

  // Games & Cognitive Engine
  static const String gameSessions = '/game-sessions';
  static String gameSessionsByPatient(String id) => '/game-sessions/$id';

  // Speech & Translation (Bhashini AI Engine)
  static const String speechSynthesize = '/translation/synthesize';
  static const String speechTranslate = '/translation/translate';
}
