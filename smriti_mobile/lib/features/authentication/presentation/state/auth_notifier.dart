import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/auth_repository.dart';
import '../../domain/auth_state.dart';

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository();
});

final authNotifierProvider =
    StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  final repo = ref.watch(authRepositoryProvider);
  return AuthNotifier(repo);
});

final lastPatientNameProvider = FutureProvider<String?>((ref) async {
  final repo = ref.watch(authRepositoryProvider);
  return await repo.getLastPatientName();
});

/// Riverpod StateNotifier managing authentication lifecycle
class AuthNotifier extends StateNotifier<AuthState> {
  final AuthRepository _repository;

  AuthNotifier(this._repository) : super(AuthState.initial()) {
    checkAuthStatus();
  }

  /// Automatically check if a persisted valid session exists
  Future<void> checkAuthStatus() async {
    state = AuthState.loading();
    try {
      final session = await _repository.restoreSession();
      if (session != null) {
        if (session.userType == 'patient') {
          state = AuthState.authenticatedPatient(
            token: session.token,
            patient: session.user,
          );
        } else {
          state = AuthState.authenticatedCaregiver(
            token: session.token,
            caregiver: session.user,
          );
        }
      } else {
        state = AuthState.unauthenticated();
      }
    } catch (e) {
      state = AuthState.unauthenticated();
    }
  }

  /// Patient PIN login
  Future<bool> loginPatient({
    required String name,
    required String pin,
    int? age,
  }) async {
    state = AuthState.loading();
    try {
      final result = await _repository.loginPatient(
        name: name,
        pin: pin,
        age: age,
      );
      state = AuthState.authenticatedPatient(
        token: result.token,
        patient: result.patient,
      );
      return true;
    } catch (e) {
      state = AuthState.error(e.toString());
      return false;
    }
  }

  /// Patient signup
  Future<bool> signupPatient({
    required String name,
    required String pin,
    int age = 70,
    String phoneNumber = '',
    String preferredLanguage = 'en',
  }) async {
    state = AuthState.loading();
    try {
      final result = await _repository.signupPatient(
        name: name,
        pin: pin,
        age: age,
        phoneNumber: phoneNumber,
        preferredLanguage: preferredLanguage,
      );
      state = AuthState.authenticatedPatient(
        token: result.token,
        patient: result.patient,
      );
      return true;
    } catch (e) {
      state = AuthState.error(e.toString());
      return false;
    }
  }

  /// Caregiver email/password login
  Future<bool> loginCaregiver({
    required String email,
    required String password,
  }) async {
    state = AuthState.loading();
    try {
      final result = await _repository.loginCaregiver(
        email: email,
        password: password,
      );
      state = AuthState.authenticatedCaregiver(
        token: result.token,
        caregiver: result.caregiver,
      );
      return true;
    } catch (e) {
      state = AuthState.error(e.toString());
      return false;
    }
  }

  /// Logout
  Future<void> logout() async {
    await _repository.logout();
    state = AuthState.unauthenticated();
  }

  /// Clear error message
  void clearError() {
    if (state.status == AuthStatus.error) {
      state = state.copyWith(status: AuthStatus.unauthenticated, errorMessage: null);
    }
  }
}
