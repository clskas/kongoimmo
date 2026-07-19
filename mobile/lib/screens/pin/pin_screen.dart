import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../../providers/auth_provider.dart';
import '../../services/pin_service.dart';
import '../../theme/app_colors.dart';
import '../main_shell.dart';

enum PinMode { setup, confirm, unlock }

class PinScreen extends StatefulWidget {
  final PinMode mode;
  final String? pendingPin;

  const PinScreen({super.key, required this.mode, this.pendingPin});

  @override
  State<PinScreen> createState() => _PinScreenState();
}

class _PinScreenState extends State<PinScreen> {
  String _pin = '';
  String? _error;

  String get _title {
    switch (widget.mode) {
      case PinMode.setup:
        return 'Créez votre code PIN';
      case PinMode.confirm:
        return 'Confirmez votre PIN';
      case PinMode.unlock:
        return 'Entrez votre PIN';
    }
  }

  String get _subtitle {
    switch (widget.mode) {
      case PinMode.setup:
        return 'Ce code local évite un SMS à chaque connexion. Choisissez 4 à 6 chiffres.';
      case PinMode.confirm:
        return 'Saisissez à nouveau le même code.';
      case PinMode.unlock:
        return 'Bienvenue — déverrouillez KongoImmo sans SMS.';
    }
  }

  Future<void> _onDigit(String d) async {
    if (_pin.length >= 6) return;
    setState(() {
      _pin += d;
      _error = null;
    });
    if (_pin.length >= 4) {
      // auto-submit at 4+ if user stops — wait for 4 minimum, submit at 4 for unlock/confirm if pending matches length
    }
    if (widget.mode == PinMode.unlock && _pin.length == 4) {
      await _submit();
    } else if (widget.mode == PinMode.setup && _pin.length == 4) {
      // wait for optional more digits — user taps Valider, or auto at 4
      await Future.delayed(const Duration(milliseconds: 200));
      if (_pin.length == 4 && mounted) await _submit();
    } else if (widget.mode == PinMode.confirm &&
        widget.pendingPin != null &&
        _pin.length == widget.pendingPin!.length) {
      await _submit();
    }
  }

  void _backspace() {
    if (_pin.isEmpty) return;
    setState(() => _pin = _pin.substring(0, _pin.length - 1));
  }

  Future<void> _submit() async {
    if (_pin.length < 4) {
      setState(() => _error = 'Minimum 4 chiffres');
      return;
    }
    try {
      if (widget.mode == PinMode.setup) {
        if (!mounted) return;
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(
            builder: (_) => PinScreen(mode: PinMode.confirm, pendingPin: _pin),
          ),
        );
        return;
      }
      if (widget.mode == PinMode.confirm) {
        if (_pin != widget.pendingPin) {
          setState(() {
            _error = 'Les codes ne correspondent pas';
            _pin = '';
          });
          return;
        }
        await PinService.setPin(_pin);
        if (!mounted) return;
        try {
          context.read<AuthProvider>().markPinReady();
        } catch (_) {}
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const MainShell()),
          (_) => false,
        );
        return;
      }
      // unlock
      final ok = await PinService.verifyPin(_pin);
      if (!ok) {
        setState(() {
          _error = 'PIN incorrect';
          _pin = '';
        });
        return;
      }
      if (!mounted) return;
      try {
        context.read<AuthProvider>().markUnlocked();
      } catch (_) {}
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(builder: (_) => const MainShell()),
        (_) => false,
      );
    } catch (e) {
      setState(() => _error = 'Erreur PIN');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.cream,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              const SizedBox(height: 32),
              Text(_title,
                  style: const TextStyle(
                      fontSize: 20, fontWeight: FontWeight.w700, color: AppColors.earth)),
              const SizedBox(height: 8),
              Text(_subtitle,
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 12, height: 1.5, color: Colors.grey.shade700)),
              const SizedBox(height: 36),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(6, (i) {
                  final filled = i < _pin.length;
                  final visible = i < 4 || i < _pin.length || widget.mode != PinMode.unlock;
                  if (!visible && i >= 4) return const SizedBox.shrink();
                  return Container(
                    margin: const EdgeInsets.symmetric(horizontal: 6),
                    width: 14,
                    height: 14,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: filled ? AppColors.gold : Colors.transparent,
                      border: Border.all(color: AppColors.gold, width: 1.5),
                    ),
                  );
                }),
              ),
              if (_error != null) ...[
                const SizedBox(height: 16),
                Text(_error!, style: const TextStyle(color: Colors.red, fontSize: 12)),
              ],
              const Spacer(),
              _Pad(onDigit: _onDigit, onBackspace: _backspace, onSubmit: _submit),
              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }
}

class _Pad extends StatelessWidget {
  final Future<void> Function(String) onDigit;
  final VoidCallback onBackspace;
  final Future<void> Function() onSubmit;

  const _Pad({
    required this.onDigit,
    required this.onBackspace,
    required this.onSubmit,
  });

  @override
  Widget build(BuildContext context) {
    final keys = [
      ['1', '2', '3'],
      ['4', '5', '6'],
      ['7', '8', '9'],
      ['⌫', '0', 'OK'],
    ];
    return Column(
      children: keys.map((row) {
        return Row(
          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
          children: row.map((k) {
            return Padding(
              padding: const EdgeInsets.all(6),
              child: SizedBox(
                width: 72,
                height: 56,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: AppColors.earth,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                      side: BorderSide(color: Colors.grey.shade300),
                    ),
                  ),
                  onPressed: () {
                    HapticFeedback.lightImpact();
                    if (k == '⌫') {
                      onBackspace();
                    } else if (k == 'OK') {
                      onSubmit();
                    } else {
                      onDigit(k);
                    }
                  },
                  child: Text(k, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600)),
                ),
              ),
            );
          }).toList(),
        );
      }).toList(),
    );
  }
}
