import 'dart:convert';
import '../models/satellite_models.dart';

class CachingService {
  // Simulating an offline cache store using an in-memory key-value database.
  // In a real Flutter app, this would use path_provider and sqflite, Hive, or shared_preferences.
  static final Map<String, String> _cacheStore = {};

  Future<void> saveMetadata(String key, SatelliteMetadataModel metadata) async {
    _cacheStore['metadata_$key'] = jsonEncode(metadata.toJson());
  }

  Future<SatelliteMetadataModel?> getMetadata(String key) async {
    final cached = _cacheStore['metadata_$key'];
    if (cached == null) return null;
    return SatelliteMetadataModel.fromJson(jsonDecode(cached) as Map<String, dynamic>);
  }

  Future<void> saveNDVI(String key, NDVIModel ndvi) async {
    _cacheStore['ndvi_$key'] = jsonEncode(ndvi.toJson());
  }

  Future<NDVIModel?> getNDVI(String key) async {
    final cached = _cacheStore['ndvi_$key'];
    if (cached == null) return null;
    return NDVIModel.fromJson(jsonDecode(cached) as Map<String, dynamic>);
  }

  Future<void> saveNDWI(String key, NDWIModel ndwi) async {
    _cacheStore['ndwi_$key'] = jsonEncode(ndwi.toJson());
  }

  Future<NDWIModel?> getNDWI(String key) async {
    final cached = _cacheStore['ndwi_$key'];
    if (cached == null) return null;
    return NDWIModel.fromJson(jsonDecode(cached) as Map<String, dynamic>);
  }

  Future<void> saveLST(String key, LSTModel lst) async {
    _cacheStore['lst_$key'] = jsonEncode(lst.toJson());
  }

  Future<LSTModel?> getLST(String key) async {
    final cached = _cacheStore['lst_$key'];
    if (cached == null) return null;
    return LSTModel.fromJson(jsonDecode(cached) as Map<String, dynamic>);
  }

  Future<void> saveVegetation(String key, VegetationModel veg) async {
    _cacheStore['veg_$key'] = jsonEncode(veg.toJson());
  }

  Future<VegetationModel?> getVegetation(String key) async {
    final cached = _cacheStore['veg_$key'];
    if (cached == null) return null;
    return VegetationModel.fromJson(jsonDecode(cached) as Map<String, dynamic>);
  }

  Future<void> saveSatelliteImage(String key, SatelliteImageModel image) async {
    _cacheStore['image_$key'] = jsonEncode(image.toJson());
  }

  Future<SatelliteImageModel?> getSatelliteImage(String key) async {
    final cached = _cacheStore['image_$key'];
    if (cached == null) return null;
    return SatelliteImageModel.fromJson(jsonDecode(cached) as Map<String, dynamic>);
  }

  Future<void> clearCache() async {
    _cacheStore.clear();
  }
}
