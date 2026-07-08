import '../services/earth_engine_service.dart';

class EarthEngineRepository {
  final EarthEngineService _service;

  EarthEngineRepository(this._service);

  Future<bool> initializeSession({
    required String serviceAccount,
    required String privateKey,
  }) async {
    try {
      return await _service.authenticate(
        serviceAccount: serviceAccount,
        privateKey: privateKey,
      );
    } catch (e) {
      // Log / handle GEE specific handshake errors
      print('GEE Authentication Repository Error: $e');
      return false;
    }
  }

  Future<bool> checkConnectionStatus() async {
    if (!_service.isAuthenticated) return false;
    try {
      final testQuery = await _service.executeRESTQuery('projects/earthengine-public/assets', {});
      return testQuery['status'] == 'success';
    } catch (_) {
      return false;
    }
  }

  void terminateSession() {
    _service.disconnect();
  }
}
