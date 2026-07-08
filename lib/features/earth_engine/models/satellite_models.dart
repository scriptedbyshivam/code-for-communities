import 'package:meta/meta.dart';

@immutable
class SatelliteImageModel {
  final String id;
  final String imageUrl;
  final DateTime date;
  final double cloudCoverPercentage;
  final String resolution;
  final List<List<double>> boundingBox;
  final Map<String, dynamic> bandMetadata;

  const SatelliteImageModel({
    required this.id,
    required this.imageUrl,
    required this.date,
    required this.cloudCoverPercentage,
    required this.resolution,
    required this.boundingBox,
    required this.bandMetadata,
  });

  SatelliteImageModel copyWith({
    String? id,
    String? imageUrl,
    DateTime? date,
    double? cloudCoverPercentage,
    String? resolution,
    List<List<double>>? boundingBox,
    Map<String, dynamic>? bandMetadata,
  }) {
    return SatelliteImageModel(
      id: id ?? this.id,
      imageUrl: imageUrl ?? this.imageUrl,
      date: date ?? this.date,
      cloudCoverPercentage: cloudCoverPercentage ?? this.cloudCoverPercentage,
      resolution: resolution ?? this.resolution,
      boundingBox: boundingBox ?? this.boundingBox,
      bandMetadata: bandMetadata ?? this.bandMetadata,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'imageUrl': imageUrl,
      'date': date.toIso8601String(),
      'cloudCoverPercentage': cloudCoverPercentage,
      'resolution': resolution,
      'boundingBox': boundingBox,
      'bandMetadata': bandMetadata,
    };
  }

  factory SatelliteImageModel.fromJson(Map<String, dynamic> json) {
    return SatelliteImageModel(
      id: json['id'] as String,
      imageUrl: json['imageUrl'] as String,
      date: DateTime.parse(json['date'] as String),
      cloudCoverPercentage: (json['cloudCoverPercentage'] as num).toDouble(),
      resolution: json['resolution'] as String,
      boundingBox: (json['boundingBox'] as List)
          .map((item) => (item as List).map((val) => (val as num).toDouble()).toList())
          .toList(),
      bandMetadata: json['bandMetadata'] as Map<String, dynamic>,
    );
  }
}

@immutable
class NDVIModel {
  final String imageId;
  final double averageNDVI;
  final List<List<double>> ndviGrid;
  final DateTime calculatedAt;
  final String status; // 'Optimal', 'Stress', 'Excellent'

  const NDVIModel({
    required this.imageId,
    required this.averageNDVI,
    required this.ndviGrid,
    required this.calculatedAt,
    required this.status,
  });

  NDVIModel copyWith({
    String? imageId,
    double? averageNDVI,
    List<List<double>>? ndviGrid,
    DateTime? calculatedAt,
    String? status,
  }) {
    return NDVIModel(
      imageId: imageId ?? this.imageId,
      averageNDVI: averageNDVI ?? this.averageNDVI,
      ndviGrid: ndviGrid ?? this.ndviGrid,
      calculatedAt: calculatedAt ?? this.calculatedAt,
      status: status ?? this.status,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'imageId': imageId,
      'averageNDVI': averageNDVI,
      'ndviGrid': ndviGrid,
      'calculatedAt': calculatedAt.toIso8601String(),
      'status': status,
    };
  }

  factory NDVIModel.fromJson(Map<String, dynamic> json) {
    return NDVIModel(
      imageId: json['imageId'] as String,
      averageNDVI: (json['averageNDVI'] as num).toDouble(),
      ndviGrid: (json['ndviGrid'] as List)
          .map((item) => (item as List).map((val) => (val as num).toDouble()).toList())
          .toList(),
      calculatedAt: DateTime.parse(json['calculatedAt'] as String),
      status: json['status'] as String,
    );
  }
}

@immutable
class NDWIModel {
  final String imageId;
  final double averageNDWI;
  final List<List<double>> ndwiGrid;
  final DateTime calculatedAt;
  final String moistureStatus; // 'High', 'Optimal', 'Water Stressed'

  const NDWIModel({
    required this.imageId,
    required this.averageNDWI,
    required this.ndwiGrid,
    required this.calculatedAt,
    required this.moistureStatus,
  });

  NDWIModel copyWith({
    String? imageId,
    double? averageNDWI,
    List<List<double>>? ndwiGrid,
    DateTime? calculatedAt,
    String? moistureStatus,
  }) {
    return NDWIModel(
      imageId: imageId ?? this.imageId,
      averageNDWI: averageNDWI ?? this.averageNDWI,
      ndwiGrid: ndwiGrid ?? this.ndwiGrid,
      calculatedAt: calculatedAt ?? this.calculatedAt,
      moistureStatus: moistureStatus ?? this.moistureStatus,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'imageId': imageId,
      'averageNDWI': averageNDWI,
      'ndwiGrid': ndwiGrid,
      'calculatedAt': calculatedAt.toIso8601String(),
      'moistureStatus': moistureStatus,
    };
  }

  factory NDWIModel.fromJson(Map<String, dynamic> json) {
    return NDWIModel(
      imageId: json['imageId'] as String,
      averageNDWI: (json['averageNDWI'] as num).toDouble(),
      ndwiGrid: (json['ndwiGrid'] as List)
          .map((item) => (item as List).map((val) => (val as num).toDouble()).toList())
          .toList(),
      calculatedAt: DateTime.parse(json['calculatedAt'] as String),
      moistureStatus: json['moistureStatus'] as String,
    );
  }
}

@immutable
class LSTModel {
  final String imageId;
  final double averageLST; // in Celsius
  final List<List<double>> lstGrid;
  final DateTime calculatedAt;
  final double maxLST;
  final double minLST;

  const LSTModel({
    required this.imageId,
    required this.averageLST,
    required this.lstGrid,
    required this.calculatedAt,
    required this.maxLST,
    required this.minLST,
  });

  LSTModel copyWith({
    String? imageId,
    double? averageLST,
    List<List<double>>? lstGrid,
    DateTime? calculatedAt,
    double? maxLST,
    double? minLST,
  }) {
    return LSTModel(
      imageId: imageId ?? this.imageId,
      averageLST: averageLST ?? this.averageLST,
      lstGrid: lstGrid ?? this.lstGrid,
      calculatedAt: calculatedAt ?? this.calculatedAt,
      maxLST: maxLST ?? this.maxLST,
      minLST: minLST ?? this.minLST,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'imageId': imageId,
      'averageLST': averageLST,
      'lstGrid': lstGrid,
      'calculatedAt': calculatedAt.toIso8601String(),
      'maxLST': maxLST,
      'minLST': minLST,
    };
  }

  factory LSTModel.fromJson(Map<String, dynamic> json) {
    return LSTModel(
      imageId: json['imageId'] as String,
      averageLST: (json['averageLST'] as num).toDouble(),
      lstGrid: (json['lstGrid'] as List)
          .map((item) => (item as List).map((val) => (val as num).toDouble()).toList())
          .toList(),
      calculatedAt: DateTime.parse(json['calculatedAt'] as String),
      maxLST: (json['maxLST'] as num).toDouble(),
      minLST: (json['minLST'] as num).toDouble(),
    );
  }
}

@immutable
class VegetationModel {
  final String imageId;
  final double greenVegetationPercentage;
  final double dryVegetationPercentage;
  final double bareSoilPercentage;
  final DateTime calculatedAt;

  const VegetationModel({
    required this.imageId,
    required this.greenVegetationPercentage,
    required this.dryVegetationPercentage,
    required this.bareSoilPercentage,
    required this.calculatedAt,
  });

  VegetationModel copyWith({
    String? imageId,
    double? greenVegetationPercentage,
    double? dryVegetationPercentage,
    double? bareSoilPercentage,
    DateTime? calculatedAt,
  }) {
    return VegetationModel(
      imageId: imageId ?? this.imageId,
      greenVegetationPercentage: greenVegetationPercentage ?? this.greenVegetationPercentage,
      dryVegetationPercentage: dryVegetationPercentage ?? this.dryVegetationPercentage,
      bareSoilPercentage: bareSoilPercentage ?? this.bareSoilPercentage,
      calculatedAt: calculatedAt ?? this.calculatedAt,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'imageId': imageId,
      'greenVegetationPercentage': greenVegetationPercentage,
      'dryVegetationPercentage': dryVegetationPercentage,
      'bareSoilPercentage': bareSoilPercentage,
      'calculatedAt': calculatedAt.toIso8601String(),
    };
  }

  factory VegetationModel.fromJson(Map<String, dynamic> json) {
    return VegetationModel(
      imageId: json['imageId'] as String,
      greenVegetationPercentage: (json['greenVegetationPercentage'] as num).toDouble(),
      dryVegetationPercentage: (json['dryVegetationPercentage'] as num).toDouble(),
      bareSoilPercentage: (json['bareSoilPercentage'] as num).toDouble(),
      calculatedAt: DateTime.parse(json['calculatedAt'] as String),
    );
  }
}

@immutable
class CloudModel {
  final String imageId;
  final double cloudCoverPercentage;
  final bool isCloudMaskApplied;
  final DateTime detectedAt;

  const CloudModel({
    required this.imageId,
    required this.cloudCoverPercentage,
    required this.isCloudMaskApplied,
    required this.detectedAt,
  });

  CloudModel copyWith({
    String? imageId,
    double? cloudCoverPercentage,
    bool? isCloudMaskApplied,
    DateTime? detectedAt,
  }) {
    return CloudModel(
      imageId: imageId ?? this.imageId,
      cloudCoverPercentage: cloudCoverPercentage ?? this.cloudCoverPercentage,
      isCloudMaskApplied: isCloudMaskApplied ?? this.isCloudMaskApplied,
      detectedAt: detectedAt ?? this.detectedAt,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'imageId': imageId,
      'cloudCoverPercentage': cloudCoverPercentage,
      'isCloudMaskApplied': isCloudMaskApplied,
      'detectedAt': detectedAt.toIso8601String(),
    };
  }

  factory CloudModel.fromJson(Map<String, dynamic> json) {
    return CloudModel(
      imageId: json['imageId'] as String,
      cloudCoverPercentage: (json['cloudCoverPercentage'] as num).toDouble(),
      isCloudMaskApplied: json['isCloudMaskApplied'] as bool,
      detectedAt: DateTime.parse(json['detectedAt'] as String),
    );
  }
}

@immutable
class SatelliteMetadataModel {
  final String sensorName; // Sentinel-2 MSI, Landsat-8 OLI
  final String orbitDirection;
  final double solarElevation;
  final double solarAzimuth;
  final DateTime acquisitionTime;
  final String dataProvider;

  const SatelliteMetadataModel({
    required this.sensorName,
    required this.orbitDirection,
    required this.solarElevation,
    required this.solarAzimuth,
    required this.acquisitionTime,
    required this.dataProvider,
  });

  Map<String, dynamic> toJson() {
    return {
      'sensorName': sensorName,
      'orbitDirection': orbitDirection,
      'solarElevation': solarElevation,
      'solarAzimuth': solarAzimuth,
      'acquisitionTime': acquisitionTime.toIso8601String(),
      'dataProvider': dataProvider,
    };
  }

  factory SatelliteMetadataModel.fromJson(Map<String, dynamic> json) {
    return SatelliteMetadataModel(
      sensorName: json['sensorName'] as String,
      orbitDirection: json['orbitDirection'] as String,
      solarElevation: (json['solarElevation'] as num).toDouble(),
      solarAzimuth: (json['solarAzimuth'] as num).toDouble(),
      acquisitionTime: DateTime.parse(json['acquisitionTime'] as String),
      dataProvider: json['dataProvider'] as String,
    );
  }
}
