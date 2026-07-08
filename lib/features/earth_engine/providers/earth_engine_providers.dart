import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/satellite_models.dart';
import '../services/caching_service.dart';
import '../services/earth_engine_service.dart';
import '../services/satellite_processing_service.dart';
import '../repositories/earth_engine_repository.dart';
import '../repositories/satellite_repository.dart';
import '../repositories/vegetation_repository.dart';

// Services Providers
final earthEngineServiceProvider = Provider<EarthEngineService>((ref) {
  return EarthEngineService();
});

final satelliteProcessingServiceProvider = Provider<SatelliteProcessingService>((ref) {
  return SatelliteProcessingService();
});

final cachingServiceProvider = Provider<CachingService>((ref) {
  return CachingService();
});

// Repositories Providers
final earthEngineRepositoryProvider = Provider<EarthEngineRepository>((ref) {
  final service = ref.watch(earthEngineServiceProvider);
  return EarthEngineRepository(service);
});

final satelliteRepositoryProvider = Provider<SatelliteRepository>((ref) {
  final processing = ref.watch(satelliteProcessingServiceProvider);
  final caching = ref.watch(cachingServiceProvider);
  return SatelliteRepository(processing, caching);
});

final vegetationRepositoryProvider = Provider<VegetationRepository>((ref) {
  final processing = ref.watch(satelliteProcessingServiceProvider);
  final caching = ref.watch(cachingServiceProvider);
  final satelliteRepo = ref.watch(satelliteRepositoryProvider);
  return VegetationRepository(processing, caching, satelliteRepo);
});

// GEE State Classes
class EarthEngineSessionState {
  final bool isInitialized;
  final bool isLoading;
  final String? errorMessage;

  EarthEngineSessionState({
    required this.isInitialized,
    required this.isLoading,
    this.errorMessage,
  });

  EarthEngineSessionState copyWith({
    bool? isInitialized,
    bool? isLoading,
    String? errorMessage,
  }) {
    return EarthEngineSessionState(
      isInitialized: isInitialized ?? this.isInitialized,
      isLoading: isLoading ?? this.isLoading,
      errorMessage: errorMessage ?? this.errorMessage,
    );
  }
}

// Session Controller
class EarthEngineSessionController extends StateNotifier<EarthEngineSessionState> {
  final EarthEngineRepository _repository;

  EarthEngineSessionController(this._repository)
      : super(EarthEngineSessionState(isInitialized: false, isLoading: false));

  Future<bool> initializeSession(String serviceAccount, String privateKey) async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    try {
      final success = await _repository.initializeSession(
        serviceAccount: serviceAccount,
        privateKey: privateKey,
      );
      state = state.copyWith(isInitialized: success, isLoading: false);
      return success;
    } catch (e) {
      state = state.copyWith(
        isInitialized: false,
        isLoading: false,
        errorMessage: e.toString(),
      );
      return false;
    }
  }

  void terminateSession() {
    _repository.terminateSession();
    state = EarthEngineSessionState(isInitialized: false, isLoading: false);
  }
}

final earthEngineSessionProvider =
    StateNotifierProvider<EarthEngineSessionController, EarthEngineSessionState>((ref) {
  final repo = ref.watch(earthEngineRepositoryProvider);
  return EarthEngineSessionController(repo);
});

// Satellite Intelligence Controller State
class SatelliteIntelligenceState {
  final bool isLoading;
  final SatelliteImageModel? latestImage;
  final NDVIModel? ndvi;
  final NDWIModel? ndwi;
  final LSTModel? lst;
  final VegetationModel? vegetation;
  final CloudModel? cloud;
  final String? error;

  SatelliteIntelligenceState({
    required this.isLoading,
    this.latestImage,
    this.ndvi,
    this.ndwi,
    this.lst,
    this.vegetation,
    this.cloud,
    this.error,
  });

  SatelliteIntelligenceState copyWith({
    bool? isLoading,
    SatelliteImageModel? latestImage,
    NDVIModel? ndvi,
    NDWIModel? ndwi,
    LSTModel? lst,
    VegetationModel? vegetation,
    CloudModel? cloud,
    String? error,
  }) {
    return SatelliteIntelligenceState(
      isLoading: isLoading ?? this.isLoading,
      latestImage: latestImage ?? this.latestImage,
      ndvi: ndvi ?? this.ndvi,
      ndwi: ndwi ?? this.ndwi,
      lst: lst ?? this.lst,
      vegetation: vegetation ?? this.vegetation,
      cloud: cloud ?? this.cloud,
      error: error ?? this.error,
    );
  }
}

class SatelliteIntelligenceController extends StateNotifier<SatelliteIntelligenceState> {
  final SatelliteRepository _satelliteRepo;
  final VegetationRepository _vegRepo;
  final SatelliteProcessingService _processingService;

  SatelliteIntelligenceController(
    this._satelliteRepo,
    this._vegRepo,
    this._processingService,
  ) : super(SatelliteIntelligenceState(isLoading: false));

  Future<void> loadSatelliteIntelligence({
    required List<List<double>> boundingBox,
    required String farmId,
  }) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      // 1. Fetch imagery
      final image = await _satelliteRepo.fetchLatestImagery(boundingBox: boundingBox);
      
      // 2. Generate band grids for processing calculations
      final rows = 5;
      final cols = 5;
      final nir = _satelliteRepo.generateMockBandMatrix(rows, cols, 0.72);
      final red = _satelliteRepo.generateMockBandMatrix(rows, cols, 0.14);
      final swir = _satelliteRepo.generateMockBandMatrix(rows, cols, 0.32);
      final thermal = _satelliteRepo.generateMockThermalMatrix(rows, cols, 302.5); // 29C K equivalent
      final qa = _satelliteRepo.generateMockBandMatrix(rows, cols, 15.0); // low noise cloud

      // 3. Compute indicators in parallel-like async sequence
      final ndvi = await _processingService.calculateNDVI(imageId: image.id, nirBand: nir, redBand: red);
      final ndwi = await _processingService.calculateNDWI(imageId: image.id, nirBand: nir, swirBand: swir);
      final lst = await _processingService.calculateLandSurfaceTemperature(imageId: image.id, thermalBand: thermal);
      final vegetation = await _vegRepo.getVegetationCover(farmId, image.id);
      final cloud = await _processingService.detectAndMaskClouds(imageId: image.id, qaBand: qa);

      state = SatelliteIntelligenceState(
        isLoading: false,
        latestImage: image,
        ndvi: ndvi,
        ndwi: ndwi,
        lst: lst,
        vegetation: vegetation,
        cloud: cloud,
      );
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }
}

final satelliteIntelligenceProvider =
    StateNotifierProvider<SatelliteIntelligenceController, SatelliteIntelligenceState>((ref) {
  final satelliteRepo = ref.watch(satelliteRepositoryProvider);
  final vegRepo = ref.watch(vegetationRepositoryProvider);
  final processing = ref.watch(satelliteProcessingServiceProvider);
  return SatelliteIntelligenceController(satelliteRepo, vegRepo, processing);
});
