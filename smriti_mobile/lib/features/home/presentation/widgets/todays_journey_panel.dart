import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../reminders/domain/reminder_model.dart';

/// Floating Glassmorphic Today's Journey Panel
class TodaysJourneyPanel extends StatelessWidget {
  final List<ReminderModel> reminders;
  final ValueChanged<String>? onTakeMedicine;
  final VoidCallback? onViewFullSchedule;
  final ValueChanged<ReminderModel>? onGameTap;

  const TodaysJourneyPanel({
    super.key,
    required this.reminders,
    this.onTakeMedicine,
    this.onViewFullSchedule,
    this.onGameTap,
  });

  IconData _getIconForType(String type) {
    switch (type.toLowerCase()) {
      case 'medicine':
        return Icons.medication_rounded;
      case 'meal':
        return Icons.local_cafe_outlined;
      case 'hydration':
        return Icons.water_drop_outlined;
      case 'game':
        return Icons.psychology_outlined;
      case 'activity':
        return Icons.directions_walk_rounded;
      default:
        return Icons.schedule_rounded;
    }
  }

  @override
  Widget build(BuildContext context) {
    // Show top 4 items sorted chronologically
    final displayItems = reminders.take(4).toList();

    return ClipRRect(
      borderRadius: BorderRadius.circular(28),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
        child: Container(
          width: 310,
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 18),
          decoration: BoxDecoration(
            color: const Color(0xFF3F2B20).withValues(alpha: 0.48),
            borderRadius: BorderRadius.circular(28),
            border: Border.all(
              color: Colors.white.withValues(alpha: 0.18),
              width: 1.2,
            ),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Header
              Row(
                children: const [
                  Icon(Icons.calendar_today_rounded,
                      size: 16, color: AppColors.champagne),
                  SizedBox(width: 8),
                  Text(
                    "Today's Journey",
                    style: TextStyle(
                      fontFamily: 'serif',
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: Colors.white,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),

              // Items
              if (displayItems.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 20),
                  child: Text(
                    'No activities scheduled for today.',
                    style: TextStyle(color: Colors.white70, fontSize: 13),
                    textAlign: TextAlign.center,
                  ),
                )
              else
                ...displayItems.map((item) {
                  final timeStr = DateFormat('h:mm a').format(item.scheduledTime);
                  final isMedicineDue =
                      item.type == 'medicine' && !item.acknowledged;

                  if (isMedicineDue) {
                    // Highlighted Pill Card
                    return Container(
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 10,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF3E4CB).withValues(alpha: 0.92),
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(
                          color: AppColors.goldLight,
                          width: 1,
                        ),
                      ),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.medication_rounded,
                            size: 22,
                            color: Color(0xFF945229),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  item.title,
                                  style: const TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w700,
                                    color: AppColors.espresso,
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                Text(
                                  'Due at $timeStr',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    color: Color(0xFF7E5B42),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          // Take Now Pill
                          Material(
                            color: const Color(0xFFB86638),
                            borderRadius: BorderRadius.circular(16),
                            child: InkWell(
                              borderRadius: BorderRadius.circular(16),
                              onTap: () => onTakeMedicine?.call(item.id),
                              child: const Padding(
                                padding: EdgeInsets.symmetric(
                                  horizontal: 12,
                                  vertical: 6,
                                ),
                                child: Text(
                                  'Take Now',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w700,
                                    color: Colors.white,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    );
                  }

                  // Standard row (or interactive game row)
                  final isGame = item.type == 'game';
                  return Material(
                    color: Colors.transparent,
                    child: InkWell(
                      borderRadius: BorderRadius.circular(12),
                      onTap: isGame ? () => onGameTap?.call(item) : null,
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 4),
                        child: Row(
                          children: [
                            Icon(
                              _getIconForType(item.type),
                              size: 18,
                              color: isGame ? AppColors.champagne : Colors.white.withValues(alpha: 0.8),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    item.title,
                                    style: TextStyle(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w500,
                                      color: item.acknowledged
                                          ? Colors.white.withValues(alpha: 0.6)
                                          : Colors.white,
                                      decoration: item.acknowledged
                                          ? TextDecoration.lineThrough
                                          : null,
                                    ),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                  Text(
                                    timeStr,
                                    style: TextStyle(
                                      fontSize: 11,
                                      color: Colors.white.withValues(alpha: 0.65),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            if (isGame && !item.acknowledged)
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                decoration: BoxDecoration(
                                  color: AppColors.champagne.withValues(alpha: 0.3),
                                  borderRadius: BorderRadius.circular(10),
                                  border: Border.all(color: AppColors.goldLight, width: 0.8),
                                ),
                                child: const Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(Icons.play_arrow_rounded, color: Colors.white, size: 14),
                                    SizedBox(width: 2),
                                    Text(
                                      'Play',
                                      style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
                                    ),
                                  ],
                                ),
                              )
                            else if (item.acknowledged)
                              const Icon(
                                Icons.check_circle_rounded,
                                size: 16,
                                color: Color(0xFF86EFAC),
                              ),
                          ],
                        ),
                      ),
                    ),
                  );
                }),

              const SizedBox(height: 10),
              const Divider(color: Colors.white24, height: 1),
              const SizedBox(height: 8),

              // View Full Schedule Link
              GestureDetector(
                onTap: onViewFullSchedule,
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 4),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: const [
                      Text(
                        'View Full Schedule',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: Colors.white,
                        ),
                      ),
                      SizedBox(width: 4),
                      Icon(Icons.arrow_forward_rounded,
                          size: 13, color: Colors.white),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
