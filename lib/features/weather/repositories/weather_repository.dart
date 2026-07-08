import 'dart:convert';
import 'dart:math';
import '../models/weather_models.dart';

abstract class WeatherProvider {
  String get name;
  Future<WeatherModel> fetchCurrentWeather(double latitude, double longitude);
  Future<List<ForecastModel>> fetchHourlyForecast(double latitude, double longitude);
  Future<List<ForecastModel>> fetchDailyForecast(double latitude, double longitude);
}

class OpenWeatherProvider implements WeatherProvider {
  @override
  String get name => 'OpenWeatherMap';

  @override
  Future<WeatherModel> fetchCurrentWeather(double latitude, double longitude) async {
    // Simulated remote fetch
    await Future.delayed(const Duration(milliseconds: 300));
    return WeatherModel(
      temperature: 31.4,
      feelsLike: 35.2,
      humidity: 78.0,
      windSpeed: 14.5,
      windDirection: 180.0,
      uvIndex: 8.5,
      pressure: 1008.0,
      sunrise: DateTime.now().subtract(const Duration(hours: 5)),
      sunset: DateTime.now().add(const Duration(hours: 6)),
      condition: 'Rainy',
      description: 'Patchy moderate rain with humid breeze',
    );
  }

  @override
  Future<List<ForecastModel>> fetchHourlyForecast(double latitude, double longitude) async {
    await Future.delayed(const Duration(milliseconds: 200));
    final now = DateTime.now();
    return List.generate(24, (index) {
      final hour = now.add(Duration(hours: index));
      return ForecastModel(
        time: hour,
        temperature: 31.0 - (index * 0.2) + (index > 12 ? -3 : 0),
        rainProbability: index < 6 ? 75.0 : index < 12 ? 40.0 : 15.0,
        rainfallAmount: index < 6 ? 2.5 : 0.0,
        condition: index < 6 ? 'Rainy' : index < 12 ? 'Cloudy' : 'Sunny',
      );
    });
  }

  @override
  Future<List<ForecastModel>> fetchDailyForecast(double latitude, double longitude) async {
    await Future.delayed(const Duration(milliseconds: 200));
    final now = DateTime.now();
    return List.generate(7, (index) {
      final day = now.add(Duration(days: index));
      return ForecastModel(
        time: day,
        temperature: 32.0 + Random().nextInt(4) - 2,
        rainProbability: index % 3 == 0 ? 80.0 : 20.0,
        rainfallAmount: index % 3 == 0 ? 12.0 : 0.0,
        condition: index % 3 == 0 ? 'Rainy' : 'Sunny',
      );
    });
  }
}

class IMDWeatherProvider implements WeatherProvider {
  @override
  String get name => 'India Meteorological Department (IMD)';

  @override
  Future<WeatherModel> fetchCurrentWeather(double latitude, double longitude) async {
    await Future.delayed(const Duration(milliseconds: 400));
    return WeatherModel(
      temperature: 30.8,
      feelsLike: 34.6,
      humidity: 82.0,
      windSpeed: 12.0,
      windDirection: 190.0,
      uvIndex: 7.0,
      pressure: 1009.0,
      sunrise: DateTime.now().subtract(const Duration(hours: 5)),
      sunset: DateTime.now().add(const Duration(hours: 6)),
      condition: 'Cloudy',
      description: 'Overcast skies as monitored by local IMD radar',
    );
  }

  @override
  Future<List<ForecastModel>> fetchHourlyForecast(double latitude, double longitude) async {
    final now = DateTime.now();
    return List.generate(24, (index) {
      return ForecastModel(
        time: now.add(Duration(hours: index)),
        temperature: 30.0 + sin(index * 0.25) * 3,
        rainProbability: index < 8 ? 60.0 : 30.0,
        rainfallAmount: index < 8 ? 1.8 : 0.0,
        condition: index < 8 ? 'Rainy' : 'Cloudy',
      );
    });
  }

  @override
  Future<List<ForecastModel>> fetchDailyForecast(double latitude, double longitude) async {
    final now = DateTime.now();
    return List.generate(7, (index) {
      return ForecastModel(
        time: now.add(Duration(days: index)),
        temperature: 31.0 + (index % 2 == 0 ? 1.0 : -1.0),
        rainProbability: 50.0,
        rainfallAmount: 3.5,
        condition: 'Cloudy',
      );
    });
  }
}

class TomorrowIOWeatherProvider implements WeatherProvider {
  @override
  String get name => 'Tomorrow.io';

  @override
  Future<WeatherModel> fetchCurrentWeather(double latitude, double longitude) async {
    await Future.delayed(const Duration(milliseconds: 350));
    return WeatherModel(
      temperature: 32.1,
      feelsLike: 36.4,
      humidity: 74.0,
      windSpeed: 16.0,
      windDirection: 175.0,
      uvIndex: 9.0,
      pressure: 1007.5,
      sunrise: DateTime.now().subtract(const Duration(hours: 5)),
      sunset: DateTime.now().add(const Duration(hours: 6)),
      condition: 'Sunny',
      description: 'Clear intervals with thermal updrafts',
    );
  }

  @override
  Future<List<ForecastModel>> fetchHourlyForecast(double latitude, double longitude) async {
    final now = DateTime.now();
    return List.generate(24, (index) => ForecastModel(
      time: now.add(Duration(hours: index)),
      temperature: 32.0 - (index * 0.1),
      rainProbability: 10.0,
      rainfallAmount: 0.0,
      condition: 'Sunny',
    ));
  }

  @override
  Future<List<ForecastModel>> fetchDailyForecast(double latitude, double longitude) async {
    final now = DateTime.now();
    return List.generate(7, (index) => ForecastModel(
      time: now.add(Duration(days: index)),
      temperature: 33.0,
      rainProbability: 15.0,
      rainfallAmount: 0.0,
      condition: 'Sunny',
    ));
  }
}

class WeatherRepository {
  WeatherProvider _activeProvider = OpenWeatherProvider();
  
  // In-memory caching variables to satisfy "Local cache & offline fallback" requirements.
  static final Map<String, String> _cache = {};
  static DateTime? _lastUpdated;

  DateTime? get lastUpdated => _lastUpdated;
  String get activeProviderName => _activeProvider.name;

  void setProvider(WeatherProvider provider) {
    _activeProvider = provider;
  }

  Future<WeatherModel> getCurrentWeather(double lat, double lng, {bool forceRefresh = false}) async {
    final cacheKey = 'current_${lat}_$lng';
    if (!forceRefresh && _cache.containsKey(cacheKey)) {
      return WeatherModel.fromJson(jsonDecode(_cache[cacheKey]!) as Map<String, dynamic>);
    }

    try {
      final weather = await _activeProvider.fetchCurrentWeather(lat, lng);
      _cache[cacheKey] = jsonEncode(weather.toJson());
      _lastUpdated = DateTime.now();
      return weather;
    } catch (e) {
      if (_cache.containsKey(cacheKey)) {
        return WeatherModel.fromJson(jsonDecode(_cache[cacheKey]!) as Map<String, dynamic>);
      }
      rethrow;
    }
  }

  Future<List<ForecastModel>> getHourlyForecast(double lat, double lng, {bool forceRefresh = false}) async {
    final cacheKey = 'hourly_${lat}_$lng';
    if (!forceRefresh && _cache.containsKey(cacheKey)) {
      final decoded = jsonDecode(_cache[cacheKey]!) as List;
      return decoded.map((e) => ForecastModel.fromJson(e as Map<String, dynamic>)).toList();
    }

    try {
      final hourly = await _activeProvider.fetchHourlyForecast(lat, lng);
      _cache[cacheKey] = jsonEncode(hourly.map((e) => e.toJson()).toList());
      return hourly;
    } catch (e) {
      if (_cache.containsKey(cacheKey)) {
        final decoded = jsonDecode(_cache[cacheKey]!) as List;
        return decoded.map((e) => ForecastModel.fromJson(e as Map<String, dynamic>)).toList();
      }
      rethrow;
    }
  }

  Future<List<ForecastModel>> getDailyForecast(double lat, double lng, {bool forceRefresh = false}) async {
    final cacheKey = 'daily_${lat}_$lng';
    if (!forceRefresh && _cache.containsKey(cacheKey)) {
      final decoded = jsonDecode(_cache[cacheKey]!) as List;
      return decoded.map((e) => ForecastModel.fromJson(e as Map<String, dynamic>)).toList();
    }

    try {
      final daily = await _activeProvider.fetchDailyForecast(lat, lng);
      _cache[cacheKey] = jsonEncode(daily.map((e) => e.toJson()).toList());
      return daily;
    } catch (e) {
      if (_cache.containsKey(cacheKey)) {
        final decoded = jsonDecode(_cache[cacheKey]!) as List;
        return decoded.map((e) => ForecastModel.fromJson(e as Map<String, dynamic>)).toList();
      }
      rethrow;
    }
  }
}
