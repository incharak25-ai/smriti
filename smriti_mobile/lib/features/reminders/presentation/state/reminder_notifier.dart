import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/reminder_repository.dart';
import '../../domain/reminder_model.dart';
import '../../../authentication/presentation/state/auth_notifier.dart';

final reminderRepositoryProvider = Provider<ReminderRepository>((ref) {
  return ReminderRepository();
});

final patientRemindersNotifierProvider =
    StateNotifierProvider<PatientRemindersNotifier, AsyncValue<List<ReminderModel>>>(
  (ref) {
    final repo = ref.watch(reminderRepositoryProvider);
    final authState = ref.watch(authNotifierProvider);
    final patientId = authState.patient?.id ?? '';
    return PatientRemindersNotifier(repo, patientId);
  },
);

class PatientRemindersNotifier
    extends StateNotifier<AsyncValue<List<ReminderModel>>> {
  final ReminderRepository _repo;
  final String _patientId;

  PatientRemindersNotifier(this._repo, this._patientId)
      : super(const AsyncValue.loading()) {
    if (_patientId.isNotEmpty) {
      loadReminders();
    } else {
      state = const AsyncValue.data([]);
    }
  }

  Future<void> loadReminders() async {
    state = const AsyncValue.loading();
    try {
      final list = await _repo.getPatientReminders(_patientId);
      if (mounted) {
        state = AsyncValue.data(list);
      }
    } catch (e, st) {
      if (mounted) {
        state = AsyncValue.error(e, st);
      }
    }
  }

  Future<void> acknowledgeReminder(String reminderId) async {
    final current = state.value;
    if (current == null) return;

    // Optimistic update
    bool newStatus = false;
    final updated = current.map((r) {
      if (r.id == reminderId) {
        newStatus = !r.acknowledged;
        return r.copyWith(acknowledged: newStatus);
      }
      return r;
    }).toList();

    state = AsyncValue.data(updated);
    await _repo.acknowledgeReminder(
      reminderId,
      patientId: _patientId,
      status: newStatus,
    );
  }
}
