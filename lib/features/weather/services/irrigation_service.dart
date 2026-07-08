import '../models/weather_models.dart';

class IrrigationDecisionService {
  
  // Calculate irrigation recommendations based on rule-based parameters
  IrrigationAdviceModel calculateIrrigationAdvice({
    required WeatherModel current,
    required List<ForecastModel> hourlyForecast,
    required double soilMoisture, // 0.0 to 100.0 percentage
    required String cropStage, // 'Initial', 'Vegetative', 'Flowering', 'Yield Formation', 'Maturity'
  }) {
    // 1. Scan rain forecast next 24 hours
    double maxRainProbability = 0.0;
    double totalExpectedRainfall = 0.0;
    
    for (var hour in hourlyForecast.take(12)) {
      if (hour.rainProbability > maxRainProbability) {
        maxRainProbability = hour.rainProbability;
      }
      totalExpectedRainfall += hour.rainfallAmount;
    }

    bool waitForRain = maxRainProbability > 65.0 && totalExpectedRainfall > 3.0;
    bool irrigateToday = !waitForRain && soilMoisture < 45.0;
    
    // Water amount calculation depending on crop stage and temperature
    double baseWater = 6.0; // Litres/m²
    if (cropStage == 'Flowering' || cropStage == 'Yield Formation') {
      baseWater += 4.0; // Higher water requirements during reproductive stages
    }
    if (current.temperature > 32.0) {
      baseWater += 2.5; // High transpiration adjustment
    }
    if (current.humidity < 40.0) {
      baseWater += 1.5;
    }
    
    // Clamp recommendation water quantity
    String recommendedQty = irrigateToday ? "${baseWater.toStringAsFixed(1)} Litres/m²" : "0.0 Litres/m²";
    
    // Best time of day selection based on wind and temp
    String bestTime = "Early Morning (6:00 AM)";
    if (current.windSpeed > 18.0) {
      bestTime = "Late Evening (6:30 PM - Wind calmer)";
    } else if (current.temperature > 34.0) {
      bestTime = "Early Morning (Avoid diurnal heat vaporization)";
    }

    double confidence = 0.85;
    if (soilMoisture > 75.0) {
      confidence = 0.95;
    }

    // Build description reasoning
    String reasoning;
    if (waitForRain) {
      reasoning = "High probability of rainfall ($maxRainProbability%) over the next 12 hours. Postpone custom irrigation to exploit natural precipitation and avoid waterlogged soil root-rot.";
    } else if (soilMoisture >= 65.0) {
      reasoning = "Current soil moisture levels are highly optimal ($soilMoisture%). Crop root saturation is adequate. Irrigation is on standby.";
    } else if (irrigateToday) {
      reasoning = "Soil moisture is below optimal thresholds ($soilMoisture%). Crop is currently in high transpiration phase during '$cropStage' stage under warm (${current.temperature}°C) conditions. Recommend applying water.";
    } else {
      reasoning = "No rain predicted, soil hydration is currently sustainable. Low risk canopy evaporation.";
    }

    return IrrigationAdviceModel(
      irrigateToday: irrigateToday,
      waitForRain: waitForRain,
      recommendedWaterQuantity: recommendedQty,
      bestTimeOfDay: bestTime,
      confidenceScore: confidence,
      reasoning: reasoning,
    );
  }

  // Generate Daily structured advisory object
  DailyAdvisoryModel generateDailyAdvisory({
    required WeatherModel current,
    required List<ForecastModel> hourlyForecast,
    required IrrigationAdviceModel irrigationAdvice,
  }) {
    bool rainExpected = false;
    for (var hour in hourlyForecast.take(24)) {
      if (hour.rainProbability > 50) {
        rainExpected = true;
        break;
      }
    }

    String sprayTime = "Early Morning (5:00 AM - 8:00 AM)";
    if (current.windSpeed > 20.0) {
      sprayTime = "Not Recommended (High wind drift risk)";
    } else if (rainExpected) {
      sprayTime = "Postpone (Rainwash chemical risk)";
    }

    String heatRisk = "Low";
    if (current.temperature > 37.0) {
      heatRisk = "High";
    } else if (current.temperature > 31.0) {
      heatRisk = "Medium";
    }

    bool fieldWorkSafe = current.temperature < 39.0 && current.windSpeed < 30.0;

    return DailyAdvisoryModel(
      irrigation: irrigationAdvice.irrigateToday ? 'Apply' : irrigationAdvice.waitForRain ? 'Wait' : 'Hold',
      rainExpected: rainExpected,
      bestTimeToSpray: sprayTime,
      heatRisk: heatRisk,
      fieldWorkSafe: fieldWorkSafe,
    );
  }

  // Detect Weather Alerts Automatically
  List<WeatherAlertModel> scanWeatherAlerts({
    required WeatherModel current,
    required List<ForecastModel> hourlyForecast,
  }) {
    List<WeatherAlertModel> alerts = [];

    // 1. Heavy Rain alert
    bool willRainHeavy = false;
    double maxRainfall = 0.0;
    for (var f in hourlyForecast.take(12)) {
      if (f.rainfallAmount > 8.0) {
        willRainHeavy = true;
        if (f.rainfallAmount > maxRainfall) {
          maxRainfall = f.rainfallAmount;
        }
      }
    }
    if (willRainHeavy) {
      alerts.add(WeatherAlertModel(
        title: "Heavy Rainfall Warning",
        severity: "Severe",
        confidence: 0.88,
        description: "Intense downpours expected within 12 hours up to ${maxRainfall.toStringAsFixed(1)}mm/hour. Risk of runoff and crop erosion.",
        recommendedAction: "Clear field drainage channels, secure young vegetable beds, and pause top-dressing fertilizer spray.",
      ));
    }

    // 2. Heat Wave alert
    if (current.temperature > 38.0) {
      alerts.add(WeatherAlertModel(
        title: "Extreme Heat Wave",
        severity: "Extreme",
        confidence: 0.95,
        description: "Ambient field temperature has breached critical threshold of ${current.temperature}°C. Extreme evapotranspiration risk.",
        recommendedAction: "Activate overhead crop misting, prioritize evening irrigation drench, and limit manual outdoor work.",
      ));
    }

    // 3. Dry Spell alert
    bool zeroRainChance = true;
    for (var f in hourlyForecast) {
      if (f.rainProbability > 15.0) {
        zeroRainChance = false;
        break;
      }
    }
    if (zeroRainChance && current.temperature > 30.0) {
      alerts.add(WeatherAlertModel(
        title: "Dry Spell Warning",
        severity: "Moderate",
        confidence: 0.82,
        description: "Prolonged dry, cloudless spell forecasted. High soil moisture depletion index.",
        recommendedAction: "Apply organic mulch around root zones to reduce vapor escape and conserve soil moisture.",
      ));
    }

    // 4. Strong Wind alert
    if (current.windSpeed > 25.0) {
      alerts.add(WeatherAlertModel(
        title: "Strong Winds Detected",
        severity: "Moderate",
        confidence: 0.90,
        description: "Wind gusts exceeding ${current.windSpeed} km/h can cause mechanical crop damage, layout lodging, and chemical spray drift.",
        recommendedAction: "Delay pesticide or chemical weed-killer applications. Reinforce staking supports for high climbing crops.",
      ));
    }

    // 5. Frost alert (Future-ready)
    if (current.temperature < 3.0) {
      alerts.add(WeatherAlertModel(
        title: "Crop Frost Warning",
        severity: "Severe",
        confidence: 0.92,
        description: "Temperatures expected to drop near freezing point (${current.temperature}°C). Crop tissue crystallisation hazard.",
        recommendedAction: "Prepare night smoke pot heaters, apply light defensive spray-misting, or cover delicate beds with mulch mats.",
      ));
    }

    return alerts;
  }
}
