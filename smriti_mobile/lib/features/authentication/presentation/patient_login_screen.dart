import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../domain/auth_state.dart';
import 'state/auth_notifier.dart';
import 'widgets/ginkgo_logo_header.dart';
import 'widgets/pin_keypad.dart';

/// Patient PIN Login Screen
/// Designed specifically for older adults with memory support needs.
/// Features large typography, warm visual cues, and tactile 4-digit entry.
class PatientLoginScreen extends ConsumerStatefulWidget {
  const PatientLoginScreen({super.key});

  @override
  ConsumerState<PatientLoginScreen> createState() => _PatientLoginScreenState();
}

class _PatientLoginScreenState extends ConsumerState<PatientLoginScreen> {
  final TextEditingController _nameController =
      TextEditingController(text: 'Ramesh Sharma');
  String _enteredPin = '';
  bool _isEditingName = false;

  @override
  void initState() {
    super.initState();
    _loadSavedPatientName();
  }

  Future<void> _loadSavedPatientName() async {
    final savedName =
        await ref.read(authRepositoryProvider).getLastPatientName();
    if (savedName != null && savedName.isNotEmpty && mounted) {
      setState(() {
        _nameController.text = savedName;
      });
    }
  }

  @override
  void dispose() {
    _nameController.dispose();
    super.dispose();
  }

  void _onPinChanged(String pin) {
    setState(() {
      _enteredPin = pin;
    });

    // Auto-submit when 4 digits are completed
    if (pin.length == 4) {
      _submitLogin(pin);
    }
  }

  Future<void> _submitLogin(String pin) async {
    final name = _nameController.text.trim();
    if (name.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          backgroundColor: AppColors.error,
          content: Text('Please enter your name first.'),
        ),
      );
      return;
    }

    final success = await ref.read(authNotifierProvider.notifier).loginPatient(
          name: name,
          pin: pin,
        );

    if (success && mounted) {
      Navigator.of(context).popUntil((route) => route.isFirst);
    } else if (!success && mounted) {
      // Clear PIN on error so user can re-try smoothly
      setState(() {
        _enteredPin = '';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authNotifierProvider);
    final isLoading = authState.isLoading;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded),
          onPressed: () {
            ref.read(authNotifierProvider.notifier).clearError();
            Navigator.pop(context);
          },
        ),
      ),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  // Golden Ginkgo Brand Header (Compact)
                  const GinkgoLogoHeader(compact: true),
                  const SizedBox(height: 18),

                  // Greeting & Patient Name Selector
                  Text(
                    'Welcome Home',
                    style: Theme.of(context).textTheme.displaySmall?.copyWith(
                          color: AppColors.brownDeep,
                          fontWeight: FontWeight.w700,
                        ),
                  ),
                  const SizedBox(height: 6),

                  // Patient Name Card (Tap to edit)
                  if (!_isEditingName)
                    GestureDetector(
                      onTap: () => setState(() => _isEditingName = true),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 10,
                        ),
                        decoration: BoxDecoration(
                          color: AppColors.ivoryCard,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: AppColors.ivoryBorder),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.person_pin_rounded,
                              size: 20,
                              color: AppColors.goldPrimary,
                            ),
                            const SizedBox(width: 8),
                            Text(
                              _nameController.text.isEmpty
                                  ? 'Enter Name'
                                  : _nameController.text,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                                color: AppColors.espresso,
                              ),
                            ),
                            const SizedBox(width: 8),
                            const Icon(
                              Icons.edit_outlined,
                              size: 16,
                              color: AppColors.brownMuted,
                            ),
                          ],
                        ),
                      ),
                    )
                  else
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _nameController,
                            autofocus: true,
                            decoration: const InputDecoration(
                              hintText: 'Your Full Name (e.g. Ramesh Sharma)',
                              isDense: true,
                            ),
                          ),
                        ),
                        IconButton(
                          icon: const Icon(Icons.check_circle_rounded,
                              color: AppColors.forestGreen),
                          onPressed: () =>
                              setState(() => _isEditingName = false),
                        ),
                      ],
                    ),

                  const SizedBox(height: 20),

                  // Prompt
                  Text(
                    'Enter your 4-digit PIN',
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          fontSize: 15,
                          color: AppColors.brownMuted,
                        ),
                  ),
                  const SizedBox(height: 16),

                  // Error Banner
                  if (authState.status == AuthStatus.error &&
                      authState.errorMessage != null)
                    Container(
                      margin: const EdgeInsets.only(bottom: 20),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 12,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.error.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: AppColors.error.withValues(alpha: 0.3),
                        ),
                      ),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.error_outline_rounded,
                            color: AppColors.error,
                            size: 20,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              authState.errorMessage!,
                              style: const TextStyle(
                                fontSize: 13,
                                color: AppColors.error,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),

                  // Keypad or Loading Spinner
                  if (isLoading)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 48),
                      child: Column(
                        children: [
                          const CircularProgressIndicator(
                            color: AppColors.goldPrimary,
                            strokeWidth: 3,
                          ),
                          const SizedBox(height: 20),
                          Text(
                            'Connecting to your living room...',
                            style: Theme.of(context)
                                .textTheme
                                .bodyMedium
                                ?.copyWith(color: AppColors.brownMuted),
                          ),
                        ],
                      ),
                    )
                  else
                    PinKeypad(
                      pin: _enteredPin,
                      onPinChanged: _onPinChanged,
                      onComplete: () => _submitLogin(_enteredPin),
                    ),

                  const SizedBox(height: 24),

                  // Quick Demo Switcher helper (for testing convenience)
                  Wrap(
                    spacing: 8,
                    alignment: WrapAlignment.center,
                    children: [
                      ActionChip(
                        label: const Text('Ramesh (Assam)'),
                        avatar: const Icon(Icons.person, size: 16),
                        backgroundColor: AppColors.ivoryCard,
                        onPressed: () {
                          setState(() {
                            _nameController.text = 'Ramesh Sharma';
                            _enteredPin = '';
                          });
                        },
                      ),
                      ActionChip(
                        label: const Text('Meera (Meghalaya)'),
                        avatar: const Icon(Icons.person, size: 16),
                        backgroundColor: AppColors.ivoryCard,
                        onPressed: () {
                          setState(() {
                            _nameController.text = 'Meera Baruah';
                            _enteredPin = '';
                          });
                        },
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  TextButton.icon(
                    onPressed: _showSignupDialog,
                    icon: const Icon(Icons.person_add_alt_1_rounded),
                    label: const Text('New User? Create Account'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  void _showSignupDialog() {
    final nameCtrl = TextEditingController();
    final pinCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.ivoryLight,
        title: const Text('Create Account'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Full Name *')),
            const SizedBox(height: 8),
            TextField(controller: pinCtrl, decoration: const InputDecoration(labelText: '4-Digit PIN *'), keyboardType: TextInputType.number, maxLength: 4),
            const SizedBox(height: 8),
            TextField(controller: phoneCtrl, decoration: const InputDecoration(labelText: 'Phone Number'), keyboardType: TextInputType.phone),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () async {
              if (nameCtrl.text.trim().isEmpty || pinCtrl.text.trim().length < 4) return;
              final ok = await ref.read(authNotifierProvider.notifier).signupPatient(
                    name: nameCtrl.text.trim(),
                    pin: pinCtrl.text.trim(),
                    phoneNumber: phoneCtrl.text.trim(),
                  );
              if (ctx.mounted) Navigator.pop(ctx);
              if (ok && mounted) Navigator.of(context).popUntil((r) => r.isFirst);
            },
            child: const Text('Create Account'),
          ),
        ],
      ),
    );
  }
}
