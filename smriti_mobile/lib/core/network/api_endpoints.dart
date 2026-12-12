/// Centralized API Endpoints for Smriti
class ApiEndpoints {
  ApiEndpoints._();

  // Health
  static const String health = '/health';

  // Authentication
  static const String patientLogin = '/patients/login';
  static const String patientBiometricLogin = '/patients/biometric-login';
  static const String caregiverLogin = '/caregivers/login';
  static const String caregiverRegister = '/caregivers/register';
  static const String caregiverGoogleLogin = '/caregivers/google-login';

  // Patient Resources
  static const String patients = '/patients';
  static String patientById(String id) => '/patients/$id';
  static String patientReminders(String id) => '/patients/$id/reminders';
  static String patientPhotos(String id) => '/patients/$id/photos';
  static String patientChat(String id) => '/patients/$id/chat';

  // Games & Cognitive Engine
  static const String gameSessions = '/games/sessions';
  static String gameSessionsByPatient(String id) => '/games/sessions/patient/$id';

  // Speech & Translation (Bhashini AI Engine)
  static const String speechSynthesize = '/translation/synthesize';
  static const String speechTranslate = '/translation/translate';
}
