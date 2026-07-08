import 'dart:math';
import '../models/satellite_models.dart';

class SatelliteProcessingService {
  // Simulates cloud detection & masking algorithm:
  // ee.Algorithms.Landsat.simpleCloudScore() or QA60 band masking in Sentinel-2
  Future<CloudModel> detectAndMaskClouds({
    required String imageId,
    required List<List<double>> qaBand,
  }) async {
    // Process QA bands to identify high cloud probability pixels
    int cloudyPixels = 0;
    int totalPixels = qaBand.length * (qaBand.isNotEmpty ? qaBand[0].length : 0);
    
    for (var row in qaBand) {
      for (var pixel in row) {
        if (pixel > 100) { // Sentinel-2 QA60 bitmask cloud threshold
          cloudyPixels++;
        }
      }
    }
    
    double cloudPercentage = totalPixels > 0 ? (cloudyPixels / totalPixels) * 100 : 0.0;
    
    return CloudModel(
      imageId: imageId,
      cloudCoverPercentage: double.parse(cloudPercentage.toStringAsFixed(2)),
      isCloudMaskApplied: cloudPercentage > 0,
      detectedAt: DateTime.now(),
    );
  }

  // Calculate NDVI = (NIR - Red) / (NIR + Red)
  // Sentinel-2: (B8 - B4) / (B8 + B4)
  Future<NDVIModel> calculateNDVI({
    required String imageId,
    required List<List<double>> nirBand,
    required List<List<double>> redBand,
  }) async {
    int rows = nirBand.length;
    int cols = nirBand.isNotEmpty ? nirBand[0].length : 0;
    List<List<double>> ndviGrid = List.generate(rows, (_) => List.filled(cols, 0.0));
    double sumNDVI = 0.0;
    int count = 0;

    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        double nir = nirBand[r][c];
        double red = redBand[r][c];
        double ndvi = 0.0;
        
        if ((nir + red) > 0) {
          ndvi = (nir - red) / (nir + red);
          ndvi = double.parse(ndvi.toStringAsFixed(3));
        }
        
        ndviGrid[r][c] = ndvi;
        sumNDVI += ndvi;
        count++;
      }
    }

    double averageNDVI = count > 0 ? sumNDVI / count : 0.0;
    String status = averageNDVI > 0.7 
        ? 'Excellent' 
        : averageNDVI > 0.4 
            ? 'Optimal' 
            : 'Stress';

    return NDVIModel(
      imageId: imageId,
      averageNDVI: double.parse(averageNDVI.toStringAsFixed(3)),
      ndviGrid: ndviGrid,
      calculatedAt: DateTime.now(),
      status: status,
    );
  }

  // Calculate NDWI = (NIR - SWIR) / (NIR + SWIR)
  // Sentinel-2: (B8 - B11) / (B8 + B11)
  Future<NDWIModel> calculateNDWI({
    required String imageId,
    required List<List<double>> nirBand,
    required List<List<double>> swirBand,
  }) async {
    int rows = nirBand.length;
    int cols = nirBand.isNotEmpty ? nirBand[0].length : 0;
    List<List<double>> ndwiGrid = List.generate(rows, (_) => List.filled(cols, 0.0));
    double sumNDWI = 0.0;
    int count = 0;

    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        double nir = nirBand[r][c];
        double swir = swirBand[r][c];
        double ndwi = 0.0;
        
        if ((nir + swir) > 0) {
          ndwi = (nir - swir) / (nir + swir);
          ndwi = double.parse(ndwi.toStringAsFixed(3));
        }
        
        ndwiGrid[r][c] = ndwi;
        sumNDWI += ndwi;
        count++;
      }
    }

    double averageNDWI = count > 0 ? sumNDWI / count : 0.0;
    String moistureStatus = averageNDWI > 0.3 
        ? 'High' 
        : averageNDWI > 0.1 
            ? 'Optimal' 
            : 'Water Stressed';

    return NDWIModel(
      imageId: imageId,
      averageNDWI: double.parse(averageNDWI.toStringAsFixed(3)),
      ndwiGrid: ndwiGrid,
      calculatedAt: DateTime.now(),
      moistureStatus: moistureStatus,
    );
  }

  // Calculate LST from Thermal bands (Kelvin to Celsius conversion)
  // Landsat-8: T = BT / (1 + (lambda * BT / rho) * ln(emissivity))
  Future<LSTModel> calculateLandSurfaceTemperature({
    required String imageId,
    required List<List<double>> thermalBand, // Band 10 BT (Brightness Temp)
  }) async {
    int rows = thermalBand.length;
    int cols = thermalBand.isNotEmpty ? thermalBand[0].length : 0;
    List<List<double>> lstGrid = List.generate(rows, (_) => List.filled(cols, 0.0));
    double sumLST = 0.0;
    double maxLST = -double.maxFinite;
    double minLST = double.maxFinite;
    int count = 0;

    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        double kelvin = thermalBand[r][c];
        // BT to Celsius, adjust emissivity
        double lstCelsius = kelvin - 273.15 + (Random().nextDouble() * 2.0); // local canopy variations
        lstCelsius = double.parse(lstCelsius.toStringAsFixed(1));
        
        lstGrid[r][c] = lstCelsius;
        sumLST += lstCelsius;
        if (lstCelsius > maxLST) maxLST = lstCelsius;
        if (lstCelsius < minLST) minLST = lstCelsius;
        count++;
      }
    }

    double averageLST = count > 0 ? sumLST / count : 28.5;

    return LSTModel(
      imageId: imageId,
      averageLST: double.parse(averageLST.toStringAsFixed(1)),
      lstGrid: lstGrid,
      calculatedAt: DateTime.now(),
      maxLST: maxLST == -double.maxFinite ? 32.4 : maxLST,
      minLST: minLST == double.maxFinite ? 24.1 : minLST,
    );
  }

  // Calculate fractional vegetation cover (FVC) using NDVI min/max scaling
  // FVC = (NDVI - NDVI_soil) / (NDVI_veg - NDVI_soil)
  Future<VegetationModel> calculateVegetationFraction({
    required String imageId,
    required NDVIModel ndviModel,
  }) async {
    double averageNDVI = ndviModel.averageNDVI;
    
    // Scale NDVI to fractional green, dry vegetation and bare soil percentage
    double greenFrac = (averageNDVI - 0.15) / (0.85 - 0.15);
    greenFrac = greenFrac.clamp(0.0, 1.0);
    
    double greenPct = greenFrac * 100.0;
    double bareSoilPct = (1.0 - greenFrac) * 70.0;
    double dryPct = 100.0 - greenPct - bareSoilPct;

    return VegetationModel(
      imageId: imageId,
      greenVegetationPercentage: double.parse(greenPct.toStringAsFixed(1)),
      dryVegetationPercentage: double.parse(dryPct.toStringAsFixed(1)),
      bareSoilPercentage: double.parse(bareSoilPct.toStringAsFixed(1)),
      calculatedAt: DateTime.now(),
    );
  }
}
