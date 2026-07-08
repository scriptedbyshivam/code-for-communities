import '../models/satellite_models.dart';
import '../services/caching_service.dart';
import '../services/satellite_processing_service.dart';
import 'satellite_repository.dart';

class VegetationRepository {
  final SatelliteProcessingService _processingService;
  final CachingService _cachingService;
  final SatelliteRepository _satelliteRepository;

  VegetationRepository(
    this._processingService,
    this._cachingService,
    this._satelliteRepository,
  );

  Future<VegetationModel> getVegetationCover(String farmId, String imageId) async {
    final cacheKey = '${farmId}_$imageId';

    // Check offline cache
    final cachedVeg = await _cachingService.getVegetation(cacheKey);
    if (cachedVeg != null) {
      return cachedVeg;
    }

    // Simulate calculations using high-resolution Sentinel multispectral bands
    final rows = 5;
    final cols = 5;
    final nir = _satelliteRepository.generateMockBandMatrix(rows, cols, 0.68);
    final red = _satelliteRepository.generateMockBandMatrix(rows, cols, 0.12);

    final ndvi = await _processingService.calculateNDVI(
      imageId: imageId,
      nirBand: nir,
      redBand: red,
    );

    final vegetationFraction = await _processingService.calculateVegetationFraction(
      imageId: imageId,
      ndviModel: ndvi,
    );

    // Save to offline cache
    await _cachingService.saveVegetation(cacheKey, vegetationFraction);
    return vegetationFraction;
  }
}
