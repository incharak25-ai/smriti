import 'dart:convert';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:audioplayers/audioplayers.dart';
import 'package:path_provider/path_provider.dart';
import '../network/dio_client.dart';
import '../network/api_endpoints.dart';

enum AudioPlaybackState { stopped, playing, paused, loading }

class AudioState {
  final AudioPlaybackState state;
  final String currentText;
  final String? language;
  final bool isVoiceNote;

  const AudioState({
    this.state = AudioPlaybackState.stopped,
    this.currentText = '',
    this.language,
    this.isVoiceNote = false,
  });

  bool get isPlaying => state == AudioPlaybackState.playing;
  bool get isPaused => state == AudioPlaybackState.paused;
  bool get isLoading => state == AudioPlaybackState.loading;

  AudioState copyWith({
    AudioPlaybackState? state,
    String? currentText,
    String? language,
    bool? isVoiceNote,
  }) {
    return AudioState(
      state: state ?? this.state,
      currentText: currentText ?? this.currentText,
      language: language ?? this.language,
      isVoiceNote: isVoiceNote ?? this.isVoiceNote,
    );
  }
}

final dioClientProvider = Provider<DioClient>((ref) => DioClient());

final appAudioServiceProvider =
    StateNotifierProvider<AppAudioService, AudioState>((ref) {
  final dioClient = ref.watch(dioClientProvider);
  return AppAudioService(dioClient);
});

/// Centralized, high-fidelity Audio & Voice Service for Smriti
/// Ensures senior-friendly cadence, stops audio overlap, and integrates Bhashini AI + Flutter TTS
class AppAudioService extends StateNotifier<AudioState> {
  final DioClient _dioClient;
  final FlutterTts _tts = FlutterTts();
  final AudioPlayer _audioPlayer = AudioPlayer();

  String _lastSpokenText = '';
  String? _lastLanguage;
  List<dynamic> _supportedTtsLanguages = [];
  bool _isTtsInitialized = false;

  AppAudioService(this._dioClient) : super(const AudioState()) {
    _initTts();
    _initAudioPlayer();
  }

  Future<void> _initTts() async {
    try {
      // 0.80 provides an unhurried, calm, conversational cadence for older adults
      await _tts.setSpeechRate(0.80);
      await _tts.setVolume(1.0);
      await _tts.setPitch(1.0);

      final langs = await _tts.getLanguages;
      if (langs is List) {
        _supportedTtsLanguages = langs;
        if (_supportedTtsLanguages.contains('en-IN')) {
          await _tts.setLanguage('en-IN');
        } else if (_supportedTtsLanguages.contains('en-US')) {
          await _tts.setLanguage('en-US');
        }
      }

      _tts.setStartHandler(() {
        if (mounted) {
          state = state.copyWith(state: AudioPlaybackState.playing);
        }
      });

      _tts.setCompletionHandler(() {
        if (mounted) {
          state = state.copyWith(state: AudioPlaybackState.stopped);
        }
      });

      _tts.setCancelHandler(() {
        if (mounted) {
          state = state.copyWith(state: AudioPlaybackState.stopped);
        }
      });

      _tts.setErrorHandler((msg) {
        debugPrint('⚠️ [TTS Error]: $msg');
        if (mounted) {
          state = state.copyWith(state: AudioPlaybackState.stopped);
        }
      });

      _isTtsInitialized = true;
    } catch (e) {
      debugPrint('⚠️ [TTS Init Exception]: $e');
    }
  }

  void _initAudioPlayer() {
    _audioPlayer.onPlayerStateChanged.listen((playerState) {
      if (!mounted) return;
      if (playerState == PlayerState.playing) {
        state = state.copyWith(state: AudioPlaybackState.playing);
      } else if (playerState == PlayerState.paused) {
        state = state.copyWith(state: AudioPlaybackState.paused);
      } else if (playerState == PlayerState.completed ||
          playerState == PlayerState.stopped) {
        state = state.copyWith(state: AudioPlaybackState.stopped);
      }
    });
  }

  /// Stops any currently playing audio stream (TTS or AudioPlayer)
  Future<void> stop() async {
    try {
      await _tts.stop();
      await _audioPlayer.stop();
    } catch (e) {
      debugPrint('⚠️ [Audio Stop Error]: $e');
    }
    if (mounted) {
      state = state.copyWith(state: AudioPlaybackState.stopped);
    }
  }

  /// Speaks text with senior-calibrated pace, trying Bhashini for regional languages
  Future<void> speak(String text, {String? language}) async {
    final cleanText = text.trim();
    if (cleanText.isEmpty) return;

    // Immediately stop any running audio to prevent overlapping speech
    await stop();

    _lastSpokenText = cleanText;
    _lastLanguage = language;

    if (mounted) {
      state = state.copyWith(
        state: AudioPlaybackState.loading,
        currentText: cleanText,
        language: language,
        isVoiceNote: false,
      );
    }

    final lang = (language ?? 'en').toLowerCase();
    final isRegional = lang.startsWith('as') || lang.startsWith('hi') || lang.startsWith('bn');

    // 1. Try Bhashini synthesis for regional languages if available
    if (isRegional) {
      final synthesized = await _trySynthesizeBhashini(cleanText, lang);
      if (synthesized) return;
    }

    // 2. Flutter TTS Fallback
    await _speakViaFlutterTts(cleanText, lang);
  }

  Future<bool> _trySynthesizeBhashini(String text, String lang) async {
    try {
      final response = await _dioClient.dio.post(
        ApiEndpoints.speechSynthesize,
        data: {
          'textToSpeak': text,
          'targetLanguage': lang,
        },
      );

      if (response.statusCode == 200 && response.data != null) {
        final b64 = response.data['audio_base64'] as String?;
        if (b64 != null && b64.isNotEmpty) {
          final bytes = base64Decode(b64);
          final tempDir = await getTemporaryDirectory();
          final tempFile = File(
              '${tempDir.path}/bhashini_${DateTime.now().millisecondsSinceEpoch}.wav');
          await tempFile.writeAsBytes(bytes, flush: true);

          if (mounted) {
            state = state.copyWith(state: AudioPlaybackState.playing);
          }
          await _audioPlayer.play(DeviceFileSource(tempFile.path));
          return true;
        }
      }
    } catch (e) {
      debugPrint('⚠️ [Bhashini Synthesis Error, falling back to TTS]: $e');
    }
    return false;
  }

  Future<void> _speakViaFlutterTts(String text, String lang) async {
    if (!_isTtsInitialized) {
      await _initTts();
    }

    try {
      if (lang.startsWith('hi')) {
        await _tts.setLanguage('hi-IN');
      } else if (lang.startsWith('as')) {
        // If Assamese is available on the engine use it; else fallback gracefully to Hindi or English
        if (_supportedTtsLanguages.contains('as-IN') || _supportedTtsLanguages.contains('as')) {
          await _tts.setLanguage('as-IN');
        } else if (_supportedTtsLanguages.contains('hi-IN')) {
          await _tts.setLanguage('hi-IN');
        } else {
          await _tts.setLanguage('en-IN');
        }
      } else {
        await _tts.setLanguage('en-IN');
      }

      await _tts.setSpeechRate(0.80);
      await _tts.setPitch(1.0);

      if (mounted) {
        state = state.copyWith(state: AudioPlaybackState.playing);
      }
      await _tts.speak(text);
    } catch (e) {
      debugPrint('⚠️ [FlutterTts Speak Error]: $e');
      if (mounted) {
        state = state.copyWith(state: AudioPlaybackState.stopped);
      }
    }
  }

  /// Pauses current audio playback
  Future<void> pause() async {
    try {
      if (state.isVoiceNote) {
        await _audioPlayer.pause();
      } else {
        await _tts.pause();
      }
      if (mounted) {
        state = state.copyWith(state: AudioPlaybackState.paused);
      }
    } catch (e) {
      await stop();
    }
  }

  /// Resumes playback if paused
  Future<void> resume() async {
    if (state.isPaused) {
      if (state.isVoiceNote) {
        await _audioPlayer.resume();
      } else {
        if (_lastSpokenText.isNotEmpty) {
          await speak(_lastSpokenText, language: _lastLanguage);
        }
      }
    }
  }

  /// Replays the last spoken text or voice note
  Future<void> replay() async {
    if (_lastSpokenText.isNotEmpty) {
      await speak(_lastSpokenText, language: _lastLanguage);
    }
  }

  /// Plays an authentic local instrument WAV recording
  Future<void> playInstrument(String instrumentName) async {
    await stop();
    try {
      final fileName = instrumentName.toLowerCase().replaceAll(' ', '_');
      final assetPath = 'audio/instruments/$fileName.wav';
      await _audioPlayer.play(AssetSource(assetPath));
    } catch (e) {
      debugPrint('⚠️ [Instrument Playback Error]: $e');
    }
  }

  /// Plays a voice note file or URL
  Future<void> playVoiceNote(String pathOrUrl) async {
    await stop();
    if (pathOrUrl.trim().isEmpty) return;

    if (mounted) {
      state = state.copyWith(
        state: AudioPlaybackState.loading,
        currentText: 'Playing voice note...',
        isVoiceNote: true,
      );
    }

    try {
      if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
        await _audioPlayer.play(UrlSource(pathOrUrl));
      } else if (File(pathOrUrl).existsSync()) {
        await _audioPlayer.play(DeviceFileSource(pathOrUrl));
      } else {
        await _audioPlayer.play(AssetSource(pathOrUrl));
      }
    } catch (e) {
      debugPrint('⚠️ [Voice Note Play Error]: $e');
      if (mounted) {
        state = state.copyWith(state: AudioPlaybackState.stopped);
      }
    }
  }
}
