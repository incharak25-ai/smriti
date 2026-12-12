import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../../core/constants/app_colors.dart';

/// Senior-Friendly Accessible Tactile PIN Keypad
/// Designed with generous tap targets (76x76), high-contrast serif numerals,
/// and clear visual feedback for older adults.
class PinKeypad extends StatelessWidget {
  final String pin;
  final ValueChanged<String> onPinChanged;
  final VoidCallback? onComplete;
  final int maxLength;

  const PinKeypad({
    super.key,
    required this.pin,
    required this.onPinChanged,
    this.onComplete,
    this.maxLength = 4,
  });

  void _handleNumberPress(String number) {
    HapticFeedback.lightImpact();
    if (pin.length < maxLength) {
      final newPin = pin + number;
      onPinChanged(newPin);
      if (newPin.length == maxLength && onComplete != null) {
        onComplete!();
      }
    }
  }

  void _handleBackspace() {
    HapticFeedback.lightImpact();
    if (pin.isNotEmpty) {
      onPinChanged(pin.substring(0, pin.length - 1));
    }
  }

  void _handleClear() {
    HapticFeedback.mediumImpact();
    onPinChanged('');
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        // 4-Digit Ginkgo Dots Visual Indicator
        _buildPinIndicators(),
        const SizedBox(height: 28),

        // Keypad Grid: 1-9, C, 0, ⌫
        ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 320),
          child: Column(
            children: [
              _buildRow(['1', '2', '3']),
              const SizedBox(height: 16),
              _buildRow(['4', '5', '6']),
              const SizedBox(height: 16),
              _buildRow(['7', '8', '9']),
              const SizedBox(height: 16),
              _buildSpecialRow(),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildPinIndicators() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: List.generate(maxLength, (index) {
        final isFilled = index < pin.length;
        return AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          margin: const EdgeInsets.symmetric(horizontal: 10),
          width: isFilled ? 22 : 18,
          height: isFilled ? 22 : 18,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: isFilled ? AppColors.goldPrimary : Colors.transparent,
            border: Border.all(
              color: isFilled ? AppColors.goldDark : AppColors.goldPrimary.withValues(alpha: 0.5),
              width: 2,
            ),
            boxShadow: isFilled
                ? [
                    BoxShadow(
                      color: AppColors.goldPrimary.withValues(alpha: 0.35),
                      blurRadius: 8,
                      offset: const Offset(0, 2),
                    ),
                  ]
                : null,
          ),
        );
      }),
    );
  }

  Widget _buildRow(List<String> items) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
      children: items.map((digit) => _buildKeyButton(digit)).toList(),
    );
  }

  Widget _buildSpecialRow() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
      children: [
        // Clear Key
        _buildActionButton(
          label: 'Clear',
          icon: null,
          onTap: _handleClear,
        ),
        // Zero Key
        _buildKeyButton('0'),
        // Backspace Key
        _buildActionButton(
          label: null,
          icon: Icons.backspace_outlined,
          onTap: _handleBackspace,
        ),
      ],
    );
  }

  Widget _buildKeyButton(String number) {
    return SizedBox(
      width: 76,
      height: 76,
      child: Material(
        color: AppColors.ivoryCard,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(38),
          side: const BorderSide(color: AppColors.ivoryBorder, width: 1.2),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(38),
          splashColor: AppColors.goldLight.withValues(alpha: 0.3),
          highlightColor: AppColors.champagne.withValues(alpha: 0.2),
          onTap: () => _handleNumberPress(number),
          child: Center(
            child: Text(
              number,
              style: const TextStyle(
                fontFamily: 'serif',
                fontSize: 28,
                fontWeight: FontWeight.w600,
                color: AppColors.brownDeep,
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildActionButton({
    String? label,
    IconData? icon,
    required VoidCallback onTap,
  }) {
    return SizedBox(
      width: 76,
      height: 76,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(38),
          splashColor: AppColors.champagne.withValues(alpha: 0.3),
          onTap: onTap,
          child: Center(
            child: icon != null
                ? Icon(
                    icon,
                    size: 26,
                    color: AppColors.brownMuted,
                  )
                : Text(
                    label ?? '',
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: AppColors.brownMuted,
                    ),
                  ),
          ),
        ),
      ),
    );
  }
}
