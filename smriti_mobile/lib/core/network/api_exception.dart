import 'package:dio/dio.dart';

/// Clean application-level exception for network & API errors
class ApiException implements Exception {
  final String message;
  final int? statusCode;
  final dynamic data;

  ApiException({
    required this.message,
    this.statusCode,
    this.data,
  });

  factory ApiException.fromDioException(DioException error) {
    switch (error.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
        return ApiException(
          message:
              'The server took too long to respond (20s timeout). Please verify your connection or retry.',
          statusCode: 408,
        );

      case DioExceptionType.badResponse:
        final status = error.response?.statusCode;
        final responseData = error.response?.data;
        String msg = 'An unexpected server error occurred ($status)';

        if (responseData is Map<String, dynamic>) {
          if (responseData['error'] != null) {
            msg = responseData['error'].toString();
          } else if (responseData['message'] != null) {
            msg = responseData['message'].toString();
          }
        } else if (responseData is String && responseData.isNotEmpty) {
          msg = responseData;
        }

        return ApiException(
          message: msg,
          statusCode: status,
          data: responseData,
        );

      case DioExceptionType.connectionError:
        return ApiException(
          message:
              'Unable to connect to the Smriti server. Please check your internet connection.',
          statusCode: 0,
        );

      case DioExceptionType.cancel:
        return ApiException(
          message: 'Request was cancelled.',
          statusCode: 499,
        );

      case DioExceptionType.badCertificate:
        return ApiException(
          message: 'SSL Certificate verification failed.',
          statusCode: 495,
        );

      case DioExceptionType.unknown:
      default:
        return ApiException(
          message: error.message ?? 'An unexpected network error occurred.',
          statusCode: null,
        );
    }
  }

  @override
  String toString() => message;
}
