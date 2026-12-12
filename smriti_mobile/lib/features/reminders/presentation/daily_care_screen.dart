import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/services/app_audio_service.dart';
import '../../authentication/presentation/state/auth_notifier.dart';
import '../domain/reminder_model.dart';
import 'state/reminder_notifier.dart';

class DailyCareScreen extends ConsumerStatefulWidget {
  const DailyCareScreen({super.key});

  @override
  ConsumerState<DailyCareScreen> createState() => _DailyCareScreenState();
}

class _DailyCareScreenState extends ConsumerState<DailyCareScreen> {
  String _selectedPeriod = 'all'; // 'all', 'morning', 'afternoon', 'evening'
  String _selectedCategory = 'all'; // 'all', 'medicine', 'meal', 'hydration', 'game'

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authNotifierProvider);
    final patientName = authState.patient?.name ?? 'Ramesh Sharma';
    final remindersAsync = ref.watch(patientRemindersNotifierProvider);

    return Scaffold(
      backgroundColor: AppColors.ivoryBackground,
      appBar: AppBar(
        backgroundColor: AppColors.ivoryCard,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: AppColors.espresso),
          onPressed: () => Navigator.pop(context),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Daily Care & Routine',
              style: TextStyle(
                fontFamily: 'serif',
                fontSize: 20,
                fontWeight: FontWeight.w700,
                color: AppColors.brownDeep,
              ),
            ),
            Text(
              'Personalised Care for $patientName',
              style: const TextStyle(
                fontSize: 12,
                color: AppColors.terracotta,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded, color: AppColors.brownDeep),
            onPressed: () {
              ref.read(patientRemindersNotifierProvider.notifier).loadReminders();
            },
          ),
        ],
      ),
      body: remindersAsync.when(
        data: (reminders) => _buildBody(context, reminders),
        loading: () => const Center(
          child: CircularProgressIndicator(color: AppColors.goldPrimary),
        ),
        error: (err, _) => Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.cloud_off_rounded, size: 48, color: AppColors.textSecondary),
              const SizedBox(height: 12),
              Text(
                'Could not load online schedule.',
                style: const TextStyle(fontSize: 16, color: AppColors.brownDeep),
              ),
              const SizedBox(height: 8),
              ElevatedButton(
                style: ElevatedButton.styleFrom(backgroundColor: AppColors.goldPrimary),
                onPressed: () {
                  ref.read(patientRemindersNotifierProvider.notifier).loadReminders();
                },
                child: const Text('Try Again', style: TextStyle(color: Colors.white)),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBody(BuildContext context, List<ReminderModel> reminders) {
    // Calculate progress
    final total = reminders.length;
    final completed = reminders.where((r) => r.acknowledged).length;
    final progress = total > 0 ? completed / total : 0.0;

    // Filter by period and category
    final filtered = reminders.where((r) {
      final hour = r.scheduledTime.hour;
      if (_selectedPeriod == 'morning' && (hour < 5 || hour >= 12)) return false;
      if (_selectedPeriod == 'afternoon' && (hour < 12 || hour >= 17)) return false;
      if (_selectedPeriod == 'evening' && hour < 17) return false;

      if (_selectedCategory != 'all' && r.type != _selectedCategory) return false;

      return true;
    }).toList();

    return RefreshIndicator(
      color: AppColors.goldPrimary,
      onRefresh: () =>
          ref.read(patientRemindersNotifierProvider.notifier).loadReminders(),
      child: ListView(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
        children: [
          // 1. Progress Banner
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF3F2B20), Color(0xFF6B442A)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(24),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.15),
                  blurRadius: 16,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      "Today's Progress",
                      style: TextStyle(
                        fontFamily: 'serif',
                        fontSize: 18,
                        fontWeight: FontWeight.w700,
                        color: Colors.white,
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: AppColors.goldPrimary.withValues(alpha: 0.35),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppColors.goldPrimary),
                      ),
                      child: Text(
                        '$completed of $total Done',
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w700,
                          fontSize: 12,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: LinearProgressIndicator(
                    value: progress,
                    backgroundColor: Colors.white.withValues(alpha: 0.2),
                    valueColor: const AlwaysStoppedAnimation<Color>(AppColors.goldPrimary),
                    minHeight: 8,
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  completed == total
                      ? '🌟 All daily care tasks completed! Wonderful day.'
                      : 'Gentle reminders prepared by your caregiver for your comfort.',
                  style: TextStyle(
                    fontSize: 12,
                    color: Colors.white.withValues(alpha: 0.85),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),

          // 2. Time Period Filter Pills
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _buildPeriodPill('All Times', 'all'),
                const SizedBox(width: 8),
                _buildPeriodPill('🌅 Morning', 'morning'),
                const SizedBox(width: 8),
                _buildPeriodPill('☀️ Afternoon', 'afternoon'),
                const SizedBox(width: 8),
                _buildPeriodPill('🌙 Evening', 'evening'),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // 3. Category Filter Chips
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _buildCategoryChip('All Types', 'all'),
                const SizedBox(width: 6),
                _buildCategoryChip('💊 Medicines', 'medicine'),
                const SizedBox(width: 6),
                _buildCategoryChip('🍲 Meals', 'meal'),
                const SizedBox(width: 6),
                _buildCategoryChip('💧 Water', 'hydration'),
                const SizedBox(width: 6),
                _buildCategoryChip('🧠 Mind Game', 'game'),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // 4. Reminder Cards
          if (filtered.isEmpty)
            Container(
              padding: const EdgeInsets.all(32),
              alignment: Alignment.center,
              child: const Column(
                children: [
                  Icon(Icons.check_circle_outline_rounded,
                      size: 48, color: AppColors.forestGreen),
                  SizedBox(height: 12),
                  Text(
                    'No routines in this section.',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                      color: AppColors.brownDeep,
                    ),
                  ),
                ],
              ),
            )
          else
            ...filtered.map((rem) => _buildReminderCard(rem)),
        ],
      ),
    );
  }

  Widget _buildPeriodPill(String label, String id) {
    final isSelected = _selectedPeriod == id;
    return ChoiceChip(
      label: Text(
        label,
        style: TextStyle(
          fontSize: 13,
          fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
          color: isSelected ? Colors.white : AppColors.brownDeep,
        ),
      ),
      selected: isSelected,
      selectedColor: AppColors.terracotta,
      backgroundColor: AppColors.ivoryCard,
      onSelected: (_) => setState(() => _selectedPeriod = id),
    );
  }

  Widget _buildCategoryChip(String label, String id) {
    final isSelected = _selectedCategory == id;
    return FilterChip(
      label: Text(
        label,
        style: TextStyle(
          fontSize: 12,
          fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
          color: isSelected ? Colors.white : AppColors.brownDeep,
        ),
      ),
      selected: isSelected,
      selectedColor: AppColors.goldPrimary,
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(
          color: isSelected ? AppColors.goldPrimary : const Color(0xFFE2D6C5),
        ),
      ),
      onSelected: (_) => setState(() => _selectedCategory = id),
    );
  }

  Widget _buildReminderCard(ReminderModel rem) {
    final timeStr = _formatTime(rem.scheduledTime);
    final iconData = _getIconForType(rem.type);
    final isDone = rem.acknowledged;

    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      decoration: BoxDecoration(
        color: isDone ? const Color(0xFFF7F5EE) : Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: isDone
              ? AppColors.forestGreen.withValues(alpha: 0.4)
              : AppColors.goldPrimary.withValues(alpha: 0.35),
          width: isDone ? 1.5 : 1.2,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Category Icon
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: isDone
                        ? AppColors.forestGreen.withValues(alpha: 0.15)
                        : _getColorForType(rem.type).withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Center(
                    child: Icon(
                      isDone ? Icons.check_circle_rounded : iconData,
                      color: isDone
                          ? AppColors.forestGreen
                          : _getColorForType(rem.type),
                      size: 24,
                    ),
                  ),
                ),
                const SizedBox(width: 14),

                // Title & Details
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF0EBE1),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              timeStr,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: AppColors.brownDeep,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          if (rem.type == 'medicine')
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: AppColors.forestGreen.withValues(alpha: 0.15),
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: const Text(
                                '✓ Caregiver Prescribed',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.forestGreen,
                                ),
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        rem.title,
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                          color: isDone ? AppColors.textSecondary : AppColors.brownDeep,
                          decoration: isDone ? TextDecoration.lineThrough : null,
                        ),
                      ),
                      if (rem.detail != null && rem.detail!.isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Text(
                          rem.detail!,
                          style: TextStyle(
                            fontSize: 13,
                            color: isDone
                                ? AppColors.textSecondary.withValues(alpha: 0.8)
                                : AppColors.textSecondary,
                            height: 1.3,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),

            // Action Buttons Row (Listen & Done)
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                // Listen Button
                TextButton.icon(
                  style: TextButton.styleFrom(
                    foregroundColor: AppColors.terracotta,
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                  ),
                  onPressed: () {
                    final text = '${rem.title}. ${rem.detail ?? ''}';
                    ref.read(appAudioServiceProvider.notifier).speak(text);
                  },
                  icon: const Icon(Icons.volume_up_rounded, size: 18),
                  label: const Text('Listen', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                ),
                const SizedBox(width: 8),

                // Mark Done Button
                ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: isDone ? AppColors.forestGreen : AppColors.goldPrimary,
                    foregroundColor: Colors.white,
                    elevation: 1,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                  ),
                  onPressed: () {
                    ref.read(patientRemindersNotifierProvider.notifier).acknowledgeReminder(rem.id);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        backgroundColor: isDone ? AppColors.brownDeep : AppColors.forestGreen,
                        content: Text(
                          isDone
                              ? 'Task un-marked.'
                              : '✓ ${rem.title} completed! Well done.',
                        ),
                        duration: const Duration(seconds: 2),
                      ),
                    );
                  },
                  icon: Icon(
                    isDone ? Icons.check_circle_rounded : Icons.radio_button_unchecked_rounded,
                    size: 18,
                  ),
                  label: Text(
                    isDone ? 'Completed' : 'Mark as Done',
                    style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  String _formatTime(DateTime dt) {
    final hour = dt.hour;
    final minute = dt.minute.toString().padLeft(2, '0');
    final period = hour >= 12 ? 'PM' : 'AM';
    final formattedHour = hour == 0 ? 12 : (hour > 12 ? hour - 12 : hour);
    return '$formattedHour:$minute $period';
  }

  IconData _getIconForType(String type) {
    switch (type) {
      case 'medicine':
        return Icons.medication_rounded;
      case 'meal':
        return Icons.restaurant_rounded;
      case 'hydration':
        return Icons.water_drop_rounded;
      case 'game':
        return Icons.extension_rounded;
      default:
        return Icons.calendar_today_rounded;
    }
  }

  Color _getColorForType(String type) {
    switch (type) {
      case 'medicine':
        return const Color(0xFFC0392B);
      case 'meal':
        return const Color(0xFFD35400);
      case 'hydration':
        return const Color(0xFF2980B9);
      case 'game':
        return const Color(0xFF8E44AD);
      default:
        return AppColors.goldPrimary;
    }
  }
}
