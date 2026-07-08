import 'dart:math';
import '../models/satellite_models.dart';
import '../services/caching_service.dart';
import '../services/satellite_processing_service.dart';

class SatelliteRepository {
  final SatelliteProcessingService _processingService;
  final CachingService _cachingService;

  SatelliteRepository(this._processingService, this._cachingService);

  // Fetches latest imagery for a bounding box coordinate grid.
  // Implements resilient "cloud mask, retry previous image" logic if cloud cover is too high.
  Future<SatelliteImageModel> fetchLatestImagery({
    required List<List<double>> boundingBox,
    double cloudThreshold = 15.0,
  }) async {
    final cacheKey = boundingBox.toString();
    
    // Check offline cache first
    final cachedImage = await _cachingService.getSatelliteImage(cacheKey);
    if (cachedImage != null) {
      return cachedImage;
    }

    // Simulate multi-date Sentinel-2 search. If image 1 is too cloudy, retry image 2
    List<Map<String, dynamic>> multiDateScenes = [
      {
        'id': 'COPERNICUS/S2_SR/20260703_CLOUD',
        'cloudPct': 45.2,
        'date': DateTime.now().subtract(const Duration(days: 1)),
        'url': 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800',
      },
      {
        'id': 'COPERNICUS/S2_SR/20260701_CLEAN',
        'cloudPct': 2.4,
        'date': DateTime.now().subtract(const Duration(days: 3)),
        'url': 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800',
      },
    ];

    SatelliteImageModel? selectedScene;

    for (var scene in multiDateScenes) {
      double cloudCover = scene['cloudPct'] as double;
      if (cloudCover <= cloudThreshold) {
        selectedScene = SatelliteImageModel(
          id: scene['id'] as String,
          imageUrl: scene['url'] as String,
          date: scene['date'] as DateTime,
          cloudCoverPercentage: cloudCover,
          resolution: '10 Meters',
          boundingBox: boundingBox,
          bandMetadata: {
            'sensor': 'Sentinel-2A MSI',
            'orbit': 'Descending',
            'sun_elevation': 58.4,
            'sun_azimuth': 120.2,
          },
        );
        break;
      }
    }

    // Fallback to the clearest available scene if all exceed the cloud threshold
    selectedScene ??= SatelliteImageModel(
      id: multiDateScenes[1]['id'] as String,
      imageUrl: multiDateScenes[1]['url'] as String,
      date: multiDateScenes[1]['date'] as DateTime,
      cloudCoverPercentage: multiDateScenes[1]['cloudPct'] as double,
      resolution: '10 Meters',
      boundingBox: boundingBox,
      bandMetadata: {
        'sensor': 'Sentinel-2A MSI',
        'orbit': 'Descending',
        'sun_elevation': 58.4,
        'sun_azimuth': 120.2,
      },
    );

    // Persist to local cache for offline availability
    await _cachingService.saveSatelliteImage(cacheKey, selectedScene);
    return selectedScene;
  }

  // Generates bands grid matrix (Red, NIR, SWIR, Thermal) for analysis calculations
  List<List<double>> generateMockBandMatrix(int rows, int cols, double baseSeed) {
    return List.generate(rows, (r) => List.generate(cols, (c) {
      final val = baseSeed + (sin(r.toDouble() * 0.5) * cos(c.toDouble() * 0.5) * 0.15) + (Random().nextDouble() * 0.05);
      return double.parse(val.clamp(0.01, 1.0).toStringAsFixed(4));
    }));
  }

  List<List<double>> generateMockThermalMatrix(int rows, int cols, double baseKelvin) {
    return List.generate(rows, (r) => List.generate(cols, (c) {
      final val = baseKelvin + (sin(r.toDouble() * 0.4) * cos(c.toDouble() * 0.4) * 3.5) + (Random().nextDouble() * 1.5);
      return double.parse(val.toStringAsFixed(1));
    }));
  }
}
