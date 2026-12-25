import 'dart:io';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smriti_mobile/core/network/api_endpoints.dart';
import 'package:smriti_mobile/features/face_recognition/data/face_embedding_service.dart';
import 'package:smriti_mobile/features/face_recognition/presentation/face_recognition_screen.dart';
import 'package:smriti_mobile/features/person_profiles/domain/person_model.dart';
import 'package:smriti_mobile/features/person_profiles/presentation/person_profiles_screen.dart';

void main() {
  group('Face Recognition & Conversation Recall Feature Tests', () {
    test('ApiEndpoints expose face recognition & enrollment routes', () {
      expect(ApiEndpoints.personsRecognizeFace, '/persons/recognize-face');
      expect(ApiEndpoints.personEnrollFace('abc123'), '/persons/abc123/enroll-face');
      expect(ApiEndpoints.personFace('abc123'), '/persons/abc123/face');
    });

    test('PersonModel parses face consent & sample count cleanly', () {
      final person = PersonModel.fromJson({
        '_id': 'p1',
        'userId': 'u1',
        'name': 'Ramesh',
        'relationship': 'Nephew',
        'faceRecognitionConsent': true,
        'faceSampleCount': 2,
      });

      expect(person.name, 'Ramesh');
      expect(person.relationship, 'Nephew');
      expect(person.faceRecognitionConsent, isTrue);
      expect(person.faceSampleCount, 2);
    });

    test('FaceEmbeddingService normalizes vectors & computes cosine similarity accurately', () {
      final v1 = FaceEmbeddingService.l2Normalize([3.0, 4.0, 0.0]);
      final norm = math.sqrt(v1.fold<double>(0.0, (acc, x) => acc + x * x));
      expect(norm, closeTo(1.0, 1e-6));
      expect(v1[0], closeTo(0.6, 1e-6));
      expect(v1[1], closeTo(0.8, 1e-6));

      final same = FaceEmbeddingService.cosineSimilarity(v1, v1);
      expect(same, closeTo(1.0, 1e-6));

      final orthogonal = FaceEmbeddingService.cosineSimilarity([1.0, 0.0, 0.0], [0.0, 1.0, 0.0]);
      expect(orthogonal, closeTo(0.0, 1e-6));
    });

    test('Bundled MobileFaceNet TFLite asset exists and is non-empty', () {
      final modelFile = File('assets/models/mobilefacenet.tflite');
      expect(modelFile.existsSync(), isTrue);
      expect(modelFile.lengthSync(), greaterThan(1000000));
    });

    testWidgets('PersonProfilesScreen and FaceRecognitionScreen mount cleanly', (tester) async {
      await tester.pumpWidget(const ProviderScope(child: MaterialApp(home: PersonProfilesScreen())));
      await tester.pump(const Duration(seconds: 2));
      expect(find.byIcon(Icons.face_retouching_natural_rounded), findsOneWidget);

      await tester.pumpWidget(const ProviderScope(child: MaterialApp(home: FaceRecognitionScreen())));
      await tester.pump(const Duration(seconds: 5));
      expect(find.text('Face Recall'), findsOneWidget);
    });
  });
}
