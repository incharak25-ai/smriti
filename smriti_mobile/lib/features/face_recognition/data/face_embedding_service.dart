import 'dart:io';
import 'dart:math' as math;
import 'dart:ui';
import 'package:google_mlkit_face_detection/google_mlkit_face_detection.dart';
import 'package:image/image.dart' as img;
import 'package:tflite_flutter/tflite_flutter.dart';

class FaceExtractionOutcome {
  final bool faceFound;
  final List<double> embedding;
  final String? message;

  const FaceExtractionOutcome({
    required this.faceFound,
    this.embedding = const [],
    this.message,
  });
}

/// On-device face detection (ML Kit) + 192-d face embedding extraction (MobileFaceNet TFLite).
class FaceEmbeddingService {
  static const String modelAssetPath = 'assets/models/mobilefacenet.tflite';
  static const int inputSize = 112;
  static const int embeddingDims = 192;

  Interpreter? _interpreter;
  FaceDetector? _detector;

  FaceDetector get _faceDetector => _detector ??= FaceDetector(
        options: FaceDetectorOptions(
          performanceMode: FaceDetectorMode.accurate,
          minFaceSize: 0.12,
        ),
      );

  Future<Interpreter> _ensureInterpreter() async {
    if (_interpreter != null) return _interpreter!;
    final options = InterpreterOptions()..threads = 2;
    _interpreter = await Interpreter.fromAsset(modelAssetPath, options: options);
    return _interpreter!;
  }

  /// L2-normalizes a face embedding vector; throws if empty/zero.
  static List<double> l2Normalize(List<double> raw) {
    if (raw.isEmpty) {
      throw ArgumentError('Embedding vector must not be empty');
    }
    var sumSq = 0.0;
    for (final v in raw) {
      sumSq += v * v;
    }
    final norm = math.sqrt(sumSq);
    if (norm < 1e-6) {
      throw ArgumentError('Embedding norm too small');
    }
    return raw.map((v) => v / norm).toList(growable: false);
  }

  /// Computes cosine similarity between two equal-length embeddings.
  static double cosineSimilarity(List<double> a, List<double> b) {
    if (a.isEmpty || a.length != b.length) return 0.0;
    var dot = 0.0;
    var normA = 0.0;
    var normB = 0.0;
    for (var i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    final denom = math.sqrt(normA) * math.sqrt(normB);
    return denom > 1e-9 ? dot / denom : 0.0;
  }

  /// Extracts a normalized 192-d face embedding from an image file captured by Camera/Picker.
  Future<FaceExtractionOutcome> extractFromFile(String imagePath) async {
    final file = File(imagePath);
    if (!file.existsSync()) {
      return const FaceExtractionOutcome(
        faceFound: false,
        message: 'Captured photo file was not found.',
      );
    }

    final inputImage = InputImage.fromFilePath(imagePath);
    final faces = await _faceDetector.processImage(inputImage);
    if (faces.isEmpty) {
      return const FaceExtractionOutcome(
        faceFound: false,
        message: 'No clear face detected. Please hold the face inside the frame in good light.',
      );
    }

    // Pick largest face in foreground
    faces.sort((a, b) {
      final areaA = a.boundingBox.width * a.boundingBox.height;
      final areaB = b.boundingBox.width * b.boundingBox.height;
      return areaB.compareTo(areaA);
    });
    final primaryBox = faces.first.boundingBox;
    if (primaryBox.width < 40 || primaryBox.height < 40) {
      return const FaceExtractionOutcome(
        faceFound: false,
        message: 'Face is too far away. Please move a little closer to the camera.',
      );
    }

    final bytes = await file.readAsBytes();
    final decoded = img.decodeImage(bytes);
    if (decoded == null) {
      return const FaceExtractionOutcome(
        faceFound: false,
        message: 'Could not read image pixels.',
      );
    }
    final oriented = img.bakeOrientation(decoded);
    final cropped = _cropAndResizeFace(oriented, primaryBox);
    final inputTensor = _buildInputTensor(cropped);

    final interpreter = await _ensureInterpreter();
    final output = List.generate(1, (_) => List<double>.filled(embeddingDims, 0.0));
    interpreter.run(inputTensor, output);

    final normalized = l2Normalize(output.first);
    return FaceExtractionOutcome(
      faceFound: true,
      embedding: normalized,
    );
  }

  img.Image _cropAndResizeFace(img.Image src, Rect box) {
    final padX = box.width * 0.12;
    final padY = box.height * 0.12;
    final x1 = math.max(0, (box.left - padX).floor());
    final y1 = math.max(0, (box.top - padY).floor());
    final x2 = math.min(src.width, (box.right + padX).ceil());
    final y2 = math.min(src.height, (box.bottom + padY).ceil());
    final w = math.max(1, x2 - x1);
    final h = math.max(1, y2 - y1);

    final crop = img.copyCrop(src, x: x1, y: y1, width: w, height: h);
    return img.copyResize(crop, width: inputSize, height: inputSize);
  }

  /// Formats [1, 112, 112, 3] FLOAT32 normalized to [-1, 1] per MobileFaceNet preprocessing.
  List<List<List<List<double>>>> _buildInputTensor(img.Image faceImg) {
    return [
      List.generate(inputSize, (y) {
        return List.generate(inputSize, (x) {
          final pixel = faceImg.getPixel(x, y);
          return [
            (pixel.r - 127.5) / 128.0,
            (pixel.g - 127.5) / 128.0,
            (pixel.b - 127.5) / 128.0,
          ];
        });
      }),
    ];
  }

  void dispose() {
    _detector?.close();
    _detector = null;
    _interpreter?.close();
    _interpreter = null;
  }
}
