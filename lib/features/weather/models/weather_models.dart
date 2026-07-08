import 'package:meta/meta.dart';

@immutable
class WeatherModel {
  final double temperature;
  final double feelsLike;
  final double humidity;
  final double windSpeed;
  final double windDirection;
  final double uvIndex;
  final double pressure;
  final DateTime sunrise;
  final DateTime sunset;
  final String condition; // 'Sunny', 'Rainy', 'Cloudy', etc.
  final String description;

  const WeatherModel({
    required this.temperature,
    required this.feelsLike,
    required this.humidity,
    required this.windSpeed,
    required this.windDirection,
    required this.uvIndex,
    required this.pressure,
    required this.sunrise,
    required this.sunset,
    required this.condition,
    required this.description,
  });

  Map<String, dynamic> toJson() {
    return {
      'temperature': temperature,
      'feelsLike': feelsLike,
      'humidity': humidity,
      'windSpeed': windSpeed,
      'windDirection': windDirection,
      'uvIndex': uvIndex,
      'pressure': pressure,
      'sunrise': sunrise.toIso8601String(),
      'sunset': sunset.toIso8601String(),
      'condition': condition,
      'description': description,
    };
  }

  factory WeatherModel.fromJson(Map<String, dynamic> json) {
    return WeatherModel(
      temperature: (json['temperature'] as num).toDouble(),
      feelsLike: (json['feelsLike'] as num).toDouble(),
      humidity: (json['humidity'] as num).toDouble(),
      windSpeed: (json['windSpeed'] as num).toDouble(),
      windDirection: (json['windDirection'] as num).toDouble(),
      uvIndex: (json['uvIndex'] as num).toDouble(),
      pressure: (json['pressure'] as num).toDouble(),
      sunrise: DateTime.parse(json['sunrise'] as String),
      sunset: DateTime.parse(json['sunset'] as String),
      condition: json['condition'] as String,
      description: json['description'] as String,
    );
  }
}

@immutable
class ForecastModel {
  final DateTime time;
  final double temperature;
  final double rainProbability;
  final double rainfallAmount; // mm
  final String condition;

  const ForecastModel({
    required this.time,
    required this.temperature,
    required this.rainProbability,
    required this.rainfallAmount,
    required this.condition,
  });

  Map<String, dynamic> toJson() {
    return {
      'time': time.toIso8601String(),
      'temperature': temperature,
      'rainProbability': rainProbability,
      'rainfallAmount': rainfallAmount,
      'condition': condition,
    };
  }

  factory ForecastModel.fromJson(Map<String, dynamic> json) {
    return ForecastModel(
      time: DateTime.parse(json['time'] as String),
      temperature: (json['temperature'] as num).toDouble(),
      rainProbability: (json['rainProbability'] as num).toDouble(),
      rainfallAmount: (json['rainfallAmount'] as num).toDouble(),
      condition: json['condition'] as String,
    );
  }
}

@immutable
class WeatherAlertModel {
  final String title;
  final String severity; // 'Minor', 'Moderate', 'Severe', 'Extreme'
  final double confidence; // 0.0 to 1.0
  final String description;
  final String recommendedAction;

  const WeatherAlertModel({
    required this.title,
    required this.severity,
    required this.confidence,
    required this.description,
    required this.recommendedAction,
  });

  Map<String, dynamic> toJson() {
    return {
      'title': title,
      'severity': severity,
      'confidence': confidence,
      'description': description,
      'recommendedAction': recommendedAction,
    };
  }

  factory WeatherAlertModel.fromJson(Map<String, dynamic> json) {
    return WeatherAlertModel(
      title: json['title'] as String,
      severity: json['severity'] as String,
      confidence: (json['confidence'] as num).toDouble(),
      description: json['description'] as String,
      recommendedAction: json['recommendedAction'] as String,
    );
  }
}

@immutable
class IrrigationAdviceModel {
  final bool irrigateToday;
  final bool waitForRain;
  final String recommendedWaterQuantity; // e.g. "12 Litres/m²"
  final String bestTimeOfDay;
  final double confidenceScore;
  final String reasoning;

  const IrrigationAdviceModel({
    required this.irrigateToday,
    required this.waitForRain,
    required this.recommendedWaterQuantity,
    required this.bestTimeOfDay,
    required this.confidenceScore,
    required this.reasoning,
  });

  Map<String, dynamic> toJson() {
    return {
      'irrigateToday': irrigateToday,
      'waitForRain': waitForRain,
      'recommendedWaterQuantity': recommendedWaterQuantity,
      'bestTimeOfDay': bestTimeOfDay,
      'confidenceScore': confidenceScore,
      'reasoning': reasoning,
    };
  }

  factory IrrigationAdviceModel.fromJson(Map<String, dynamic> json) {
    return IrrigationAdviceModel(
      irrigateToday: json['irrigateToday'] as bool,
      waitForRain: json['waitForRain'] as bool,
      recommendedWaterQuantity: json['recommendedWaterQuantity'] as String,
      bestTimeOfDay: json['bestTimeOfDay'] as String,
      confidenceScore: (json['confidenceScore'] as num).toDouble(),
      reasoning: json['reasoning'] as String,
    );
  }
}

@immutable
class DailyAdvisoryModel {
  final String irrigation; // 'Apply', 'Hold', 'Wait'
  final bool rainExpected;
  final String bestTimeToSpray;
  final String heatRisk; // 'Low', 'Medium', 'High'
  final bool fieldWorkSafe;

  const DailyAdvisoryModel({
    required this.irrigation,
    required this.rainExpected,
    required this.bestTimeToSpray,
    required this.heatRisk,
    required this.fieldWorkSafe,
  });

  Map<String, dynamic> toJson() {
    return {
      'irrigation': irrigation,
      'rainExpected': rainExpected,
      'bestTimeToSpray': bestTimeToSpray,
      'heatRisk': heatRisk,
      'fieldWorkSafe': fieldWorkSafe,
    };
  }

  factory DailyAdvisoryModel.fromJson(Map<String, dynamic> json) {
    return DailyAdvisoryModel(
      irrigation: json['irrigation'] as String,
      rainExpected: json['rainExpected'] as bool,
      bestTimeToSpray: json['bestTimeToSpray'] as String,
      heatRisk: json['heatRisk'] as String,
      fieldWorkSafe: json['fieldWorkSafe'] as bool,
    );
  }
}
