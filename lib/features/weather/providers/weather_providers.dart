import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/weather_models.dart';
import '../repositories/weather_repository.dart';
import '../services/irrigation_service.dart';

// Services and repositories DI
final weatherRepositoryProvider = Provider<WeatherRepository>((ref) {
  return WeatherRepository();
});

final irrigationServiceProvider = Provider<IrrigationDecisionService>((ref) {
  return IrrigationDecisionService();
});

// State classes for Weather Module
class WeatherState {
  final bool isLoading;
  final WeatherModel? current;
  final List<ForecastModel> hourly;
  final List<ForecastModel> daily;
  final List<WeatherAlertModel> alerts;
  final IrrigationAdviceModel? irrigationAdvice;
  final DailyAdvisoryModel? dailyAdvisory;
  final String? error;
  final DateTime? lastUpdated;
  final String activeProvider;

  WeatherState({
    required this.isLoading,
    this.current,
    this.hourly = const [],
    this.daily = const [],
    this.alerts = const [],
    this.irrigationAdvice,
    this.dailyAdvisory,
    this.error,
    this.lastUpdated,
    required this.activeProvider,
  });

  WeatherState copyWith({
    bool? isLoading,
    WeatherModel? current,
    List<ForecastModel>? hourly,
    List<ForecastModel>? daily,
    List<WeatherAlertModel>? alerts,
    IrrigationAdviceModel? irrigationAdvice,
    DailyAdvisoryModel? dailyAdvisory,
    String? error,
    DateTime? lastUpdated,
    String? activeProvider,
  }) {
    return WeatherState(
      isLoading: isLoading ?? this.isLoading,
      current: current ?? this.current,
      hourly: hourly ?? this.hourly,
      daily: daily ?? this.daily,
      alerts: alerts ?? this.alerts,
      irrigationAdvice: irrigationAdvice ?? this.irrigationAdvice,
      dailyAdvisory: dailyAdvisory ?? this.dailyAdvisory,
      error: error ?? this.error,
      lastUpdated: lastUpdated ?? this.lastUpdated,
      activeProvider: activeProvider ?? this.activeProvider,
    );
  }
}

class WeatherNotifier extends StateNotifier<WeatherState> {
  final WeatherRepository _repository;
  final IrrigationDecisionService _irrigationService;

  WeatherNotifier(this._repository, this._irrigationService)
      : super(WeatherState(isLoading: false, activeProvider: 'OpenWeatherMap'));

  Future<void> loadWeather({
    required double latitude,
    required double longitude,
    double soilMoisture = 40.0,
    String cropStage = 'Vegetative',
    bool forceRefresh = false,
  }) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      // 1. Fetch from repository (handles caching & offline internally)
      final current = await _repository.getCurrentWeather(latitude, longitude, forceRefresh: forceRefresh);
      final hourly = await _repository.getHourlyForecast(latitude, longitude, forceRefresh: forceRefresh);
      final daily = await _repository.getDailyForecast(latitude, longitude, forceRefresh: forceRefresh);

      // 2. Run rule-based irrigation & advisory calculations
      final irrigationAdvice = _irrigationService.calculateIrrigationAdvice(
        current: current,
        hourlyForecast: hourly,
        soilMoisture: soilMoisture,
        cropStage: cropStage,
      );

      final dailyAdvisory = _irrigationService.generateDailyAdvisory(
        current: current,
        hourlyForecast: hourly,
        irrigationAdvice: irrigationAdvice,
      );

      // 3. Scan for weather alerts
      final alerts = _irrigationService.scanWeatherAlerts(
        current: current,
        hourlyForecast: hourly,
      );

      state = WeatherState(
        isLoading: false,
        current: current,
        hourly: hourly,
        daily: daily,
        alerts: alerts,
        irrigationAdvice: irrigationAdvice,
        dailyAdvisory: dailyAdvisory,
        lastUpdated: _repository.lastUpdated,
        activeProvider: _repository.activeProviderName,
      );
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  void switchWeatherProvider(WeatherProvider newProvider, double lat, double lng) {
    _repository.setProvider(newProvider);
    loadWeather(latitude: lat, longitude: lng, forceRefresh: true);
  }
}

final weatherNotifierProvider = StateNotifierProvider<WeatherNotifier, WeatherState>((ref) {
  final repo = ref.watch(weatherRepositoryProvider);
  final service = ref.watch(irrigationServiceProvider);
  return WeatherNotifier(repo, service);
});
