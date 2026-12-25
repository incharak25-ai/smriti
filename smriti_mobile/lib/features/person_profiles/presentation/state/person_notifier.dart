import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../authentication/presentation/state/auth_notifier.dart';
import '../../data/person_repository.dart';
import '../../domain/person_model.dart';

class PersonsState {
  final bool isLoading;
  final String? error;
  final List<PersonModel> persons;
  final String searchQuery;

  const PersonsState({
    this.isLoading = false,
    this.error,
    this.persons = const [],
    this.searchQuery = '',
  });

  PersonsState copyWith({
    bool? isLoading,
    String? error,
    List<PersonModel>? persons,
    String? searchQuery,
  }) {
    return PersonsState(
      isLoading: isLoading ?? this.isLoading,
      error: error,
      persons: persons ?? this.persons,
      searchQuery: searchQuery ?? this.searchQuery,
    );
  }
}

final personNotifierProvider = StateNotifierProvider<PersonNotifier, PersonsState>((ref) {
  final repo = ref.watch(personRepositoryProvider);
  final auth = ref.watch(authNotifierProvider);
  return PersonNotifier(repo, auth.patient?.id);
});

class PersonNotifier extends StateNotifier<PersonsState> {
  final PersonRepository _repo;
  final String? _patientId;

  PersonNotifier(this._repo, this._patientId) : super(const PersonsState());

  Future<void> loadPersons({String query = ''}) async {
    state = state.copyWith(isLoading: true, error: null, searchQuery: query);
    try {
      final list = await _repo.listPersons(query: query, patientId: _patientId);
      if (mounted) state = state.copyWith(isLoading: false, persons: list);
    } catch (e) {
      if (mounted) state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<PersonModel?> addPerson({
    required String name,
    String relationship = '',
    String location = '',
    String occupation = '',
    String familyDetails = '',
    String contactPhone = '',
    String notes = '',
    bool voicePrintConsent = false,
    String speakerLabel = '',
  }) async {
    final created = await _repo.createPerson(
      name: name,
      relationship: relationship,
      location: location,
      occupation: occupation,
      familyDetails: familyDetails,
      contactPhone: contactPhone,
      notes: notes,
      voicePrintConsent: voicePrintConsent,
      speakerLabel: speakerLabel,
    );
    await loadPersons(query: state.searchQuery);
    return created;
  }

  Future<void> updatePerson(String personId, Map<String, dynamic> updates) async {
    await _repo.updatePerson(personId, updates);
    await loadPersons(query: state.searchQuery);
  }

  Future<void> deletePerson(String personId) async {
    await _repo.deletePerson(personId);
    await loadPersons(query: state.searchQuery);
  }

  Future<void> mergePersons(String primaryId, String duplicateId) async {
    await _repo.mergePersons(primaryId, duplicateId);
    await loadPersons(query: state.searchQuery);
  }
}
