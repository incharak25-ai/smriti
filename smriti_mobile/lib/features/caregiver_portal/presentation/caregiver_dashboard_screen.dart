import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/network/api_endpoints.dart';
import '../../../core/network/dio_client.dart';
import '../../../shared/widgets/smriti_cards.dart';
import '../../authentication/domain/patient_model.dart';
import '../../games/presentation/cognitive_games_screen.dart';
import '../../memory_bank/data/memory_repository.dart';

class CaregiverDashboardScreen extends ConsumerStatefulWidget {
  const CaregiverDashboardScreen({super.key});

  @override
  ConsumerState<CaregiverDashboardScreen> createState() => _CaregiverDashboardScreenState();
}

class _CaregiverDashboardScreenState extends ConsumerState<CaregiverDashboardScreen> {
  List<PatientModel> _patients = const [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadPatients();
  }

  Future<void> _loadPatients() async {
    setState(() { _loading = true; _error = null; });
    try {
      final res = await DioClient().dio.get(ApiEndpoints.patients);
      final raw = res.data as List<dynamic>? ?? [];
      if (mounted) {
        setState(() {
          _patients = raw.map((e) => PatientModel.fromJson(Map<String, dynamic>.from(e as Map))).toList();
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  Future<void> _openSharedMemories(PatientModel p) async {
    final mems = await ref.read(memoryRepositoryProvider).listMemories(patientId: p.id, familyScope: true);
    if (!mounted) return;
    showModalBottomSheet(
      context: context,
      backgroundColor: AppColors.ivoryLight,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (_) => Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('${p.name} — Shared Memories (${mems.length})', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
            const SizedBox(height: 12),
            if (mems.isEmpty)
              const Text('No memories have been shared with family/caregivers yet.')
            else
              Flexible(
                child: ListView.builder(
                  shrinkWrap: true,
                  itemCount: mems.length,
                  itemBuilder: (_, idx) => ListTile(
                    title: Text(mems[idx].content),
                    subtitle: Text('${mems[idx].category.label} • ${mems[idx].dateLabel}'),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Caregiver Portal')),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.goldPrimary))
          : _error != null
              ? Center(child: Text(_error!))
              : RefreshIndicator(
                  onRefresh: _loadPatients,
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      ElevatedButton.icon(
                        onPressed: () => Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => const CognitiveGamesScreen()),
                        ),
                        icon: const Icon(Icons.extension_rounded),
                        label: const Text('Open Cognitive Games Suite'),
                      ),
                      const SizedBox(height: 16),
                      const Text('Assigned Patients', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                      const SizedBox(height: 10),
                      if (_patients.isEmpty)
                        const SmritiEmptyCard(
                          icon: Icons.medical_information_outlined,
                          title: 'No Assigned Patients',
                          subtitle: 'Patients assigned to your caregiver account appear here.',
                        )
                      else
                        ..._patients.map((p) => Card(
                              margin: const EdgeInsets.only(bottom: 10),
                              child: ListTile(
                                leading: const CircleAvatar(
                                  backgroundColor: AppColors.goldPrimary,
                                  child: Icon(Icons.elderly_rounded, color: Colors.white),
                                ),
                                title: Text(p.name, style: const TextStyle(fontWeight: FontWeight.w700)),
                                subtitle: Text('${p.location ?? ''} • ${p.cognitiveStage ?? 'Memory Support'}'),
                                trailing: TextButton(
                                  onPressed: () => _openSharedMemories(p),
                                  child: const Text('Shared Memories'),
                                ),
                              ),
                            )),
                    ],
                  ),
                ),
    );
  }
}
