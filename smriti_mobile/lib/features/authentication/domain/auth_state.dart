import 'patient_model.dart';
import 'caregiver_model.dart';

enum AuthStatus {
  initial,
  loading,
  authenticated,
  unauthenticated,
  error,
}

enum UserType {
  patient,
  caregiver,
}

/// Authentication State representation
class AuthState {
  final AuthStatus status;
  final UserType? userType;
  final String? token;
  final PatientModel? patient;
  final CaregiverModel? caregiver;
  final String? errorMessage;

  const AuthState({
    this.status = AuthStatus.initial,
    this.userType,
    this.token,
    this.patient,
    this.caregiver,
    this.errorMessage,
  });

  bool get isAuthenticated => status == AuthStatus.authenticated && token != null;
  bool get isLoading => status == AuthStatus.loading;
  bool get isPatient => userType == UserType.patient;
  bool get isCaregiver => userType == UserType.caregiver;

  AuthState copyWith({
    AuthStatus? status,
    UserType? userType,
    String? token,
    PatientModel? patient,
    CaregiverModel? caregiver,
    String? errorMessage,
  }) {
    return AuthState(
      status: status ?? this.status,
      userType: userType ?? this.userType,
      token: token ?? this.token,
      patient: patient ?? this.patient,
      caregiver: caregiver ?? this.caregiver,
      errorMessage: errorMessage ?? this.errorMessage,
    );
  }

  factory AuthState.initial() => const AuthState(status: AuthStatus.initial);

  factory AuthState.loading() => const AuthState(status: AuthStatus.loading);

  factory AuthState.authenticatedPatient({
    required String token,
    required PatientModel patient,
  }) {
    return AuthState(
      status: AuthStatus.authenticated,
      userType: UserType.patient,
      token: token,
      patient: patient,
    );
  }

  factory AuthState.authenticatedCaregiver({
    required String token,
    required CaregiverModel caregiver,
  }) {
    return AuthState(
      status: AuthStatus.authenticated,
      userType: UserType.caregiver,
      token: token,
      caregiver: caregiver,
    );
  }

  factory AuthState.unauthenticated() =>
      const AuthState(status: AuthStatus.unauthenticated);

  factory AuthState.error(String message) =>
      AuthState(status: AuthStatus.error, errorMessage: message);
}
