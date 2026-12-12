import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:audioplayers/audioplayers.dart';

enum NarrationState { stopped, playing, paused }

/// High-fidelity Audio Narration & Voice Service
/// Handles senior-friendly TTS storytelling and authentic voice note playback
class AudioNarrationService {
  final FlutterTts _tts = FlutterTts();
  final AudioPlayer _audioPlayer = AudioPlayer();

  NarrationState _narrationState = NarrationState.stopped;
  NarrationState get narrationState => _narrationState;
  bool get isSpeaking => _narrationState == NarrationState.playing;

  bool _isPlayingVoiceNote = false;
  bool get isPlayingVoiceNote => _isPlayingVoiceNote;

  VoidCallback? onStateChanged;

  AudioNarrationService() {
    _initTts();
    _initAudioPlayer();
  }

  Future<void> _initTts() async {
    try {
      await _tts.setSpeechRate(0.80); // Senior-friendly natural unhurried cadence
      await _tts.setVolume(1.0);
      await _tts.setPitch(1.0); // Natural conversational pitch

      // Check available languages
      final languages = await _tts.getLanguages;
      if (languages is List) {
        if (languages.contains('en-IN')) {
          await _tts.setLanguage('en-IN');
        } else if (languages.contains('en-US')) {
          await _tts.setLanguage('en-US');
        }
      }

      _tts.setStartHandler(() {
        _narrationState = NarrationState.playing;
        onStateChanged?.call();
      });

      _tts.setCompletionHandler(() {
        _narrationState = NarrationState.stopped;
        onStateChanged?.call();
      });

      _tts.setCancelHandler(() {
        _narrationState = NarrationState.stopped;
        onStateChanged?.call();
      });

      _tts.setErrorHandler((msg) {
        debugPrint('⚠️ [TTS Error]: $msg');
        _narrationState = NarrationState.stopped;
        onStateChanged?.call();
      });
    } catch (e) {
      debugPrint('⚠️ TTS init exception: $e');
    }
  }

  void _initAudioPlayer() {
    _audioPlayer.onPlayerStateChanged.listen((state) {
      _isPlayingVoiceNote = state == PlayerState.playing;
      onStateChanged?.call();
    });
  }

  Future<void> setLanguage(String langCode) async {
    try {
      if (langCode.startsWith('hi')) {
        await _tts.setLanguage('hi-IN');
      } else if (langCode.startsWith('as')) {
        // Fallback to Hindi or Indian English if Assamese TTS engine is unavailable
        await _tts.setLanguage('hi-IN');
      } else {
        await _tts.setLanguage('en-IN');
      }
    } catch (e) {
      debugPrint('⚠️ Could not set TTS language: $e');
    }
  }

  Future<void> speak(String text, {String? language}) async {
    await stop();
    if (text.trim().isEmpty) return;

    if (language != null) {
      await setLanguage(language);
    }

    _narrationState = NarrationState.playing;
    onStateChanged?.call();

    try {
      await _tts.speak(text);
    } catch (e) {
      debugPrint('⚠️ TTS speak error: $e');
      _narrationState = NarrationState.stopped;
      onStateChanged?.call();
    }
  }

  Future<void> pause() async {
    try {
      await _tts.pause();
      _narrationState = NarrationState.paused;
      onStateChanged?.call();
    } catch (e) {
      await stop();
    }
  }

  Future<void> stop() async {
    try {
      await _tts.stop();
      await _audioPlayer.stop();
      _narrationState = NarrationState.stopped;
      _isPlayingVoiceNote = false;
      onStateChanged?.call();
    } catch (e) {
      debugPrint('⚠️ Audio stop error: $e');
    }
  }

  Future<void> playVoiceNote(String pathOrUrl) async {
    await stop();
    if (pathOrUrl.isEmpty) return;

    try {
      _isPlayingVoiceNote = true;
      onStateChanged?.call();

      if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
        await _audioPlayer.play(UrlSource(pathOrUrl));
      } else if (File(pathOrUrl).existsSync()) {
        await _audioPlayer.play(DeviceFileSource(pathOrUrl));
      } else {
        await _audioPlayer.play(AssetSource(pathOrUrl));
      }
    } catch (e) {
      debugPrint('⚠️ AudioPlayer play error: $e');
      _isPlayingVoiceNote = false;
      onStateChanged?.call();
    }
  }

  void dispose() {
    _tts.stop();
    _audioPlayer.dispose();
  }
}
