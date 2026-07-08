import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../providers/weather_providers.dart';
import '../repositories/weather_repository.dart';

class WeatherDashboardPage extends ConsumerStatefulWidget {
  final double latitude;
  final double longitude;

  const WeatherDashboardPage({
    Key? key,
    required this.latitude,
    required this.longitude,
  }) : super(key: key);

  @override
  ConsumerState<WeatherDashboardPage> createState() => _WeatherDashboardPageState();
}

class _WeatherDashboardPageState extends ConsumerState<WeatherDashboardPage> {
  final double mockSoilMoisture = 38.0;
  final String mockCropStage = 'Flowering';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(weatherNotifierProvider.notifier).loadWeather(
            latitude: widget.latitude,
            longitude: widget.longitude,
            soilMoisture: mockSoilMoisture,
            cropStage: mockCropStage,
          );
    });
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(weatherNotifierProvider);

    return Scaffold(
      backgroundColor: const Color(0xFF0F172A), // Dark elegant slate background
      appBar: AppBar(
        title: const Text(
          'Weather Intelligence Suite',
          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: Colors.white),
        ),
        backgroundColor: Colors.transparent,
        elevation: 0,
        centerTitle: true,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: Colors.white),
            onPressed: () {
              ref.read(weatherNotifierProvider.notifier).loadWeather(
                    latitude: widget.latitude,
                    longitude: widget.longitude,
                    soilMoisture: mockSoilMoisture,
                    cropStage: mockCropStage,
                    forceRefresh: true,
                  );
            },
          ),
          PopupMenuButton<String>(
            icon: const Icon(Icons.swap_horiz, color: Colors.white),
            onSelected: (val) {
              if (val == 'open') {
                ref.read(weatherNotifierProvider.notifier).switchWeatherProvider(
                      OpenWeatherProvider(),
                      widget.latitude,
                      widget.longitude,
                    );
              } else if (val == 'imd') {
                ref.read(weatherNotifierProvider.notifier).switchWeatherProvider(
                      IMDWeatherProvider(),
                      widget.latitude,
                      widget.longitude,
                    );
              } else if (val == 'tomorrow') {
                ref.read(weatherNotifierProvider.notifier).switchWeatherProvider(
                      TomorrowIOWeatherProvider(),
                      widget.latitude,
                      widget.longitude,
                    );
              }
            },
            itemBuilder: (context) => [
              const PopupMenuItem(value: 'open', child: Text('OpenWeatherMap')),
              const PopupMenuItem(value: 'imd', child: Text('IMD Radar')),
              const PopupMenuItem(value: 'tomorrow', child: Text('Tomorrow.io')),
            ],
          )
        ],
      ),
      body: state.isLoading
          ? const Center(child: CircularProgressIndicator(color: Colors.green))
          : state.error != null
              ? Center(child: Text('Error: ${state.error}', style: const TextStyle(color: Colors.red)))
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // Active provider badge
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                        decoration: BoxDecoration(
                          color: Colors.green.withOpacity(0.15),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: Colors.green.withOpacity(0.3)),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(Icons.sensors, color: Colors.green, size: 14),
                            const SizedBox(width: 6),
                            Text(
                              'PROVIDER: ${state.activeProvider}',
                              style: const TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.bold,
                                color: Colors.green,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),

                      // Alerts section
                      if (state.alerts.isNotEmpty) ...[
                        ...state.alerts.map((alert) => _buildAlertCard(alert)),
                        const SizedBox(height: 16),
                      ],

                      // Hero Weather Card
                      if (state.current != null) _buildHeroWeatherCard(state.current!),
                      const SizedBox(height: 16),

                      // Rule-Based Crop & Irrigation Advisor Card
                      if (state.irrigationAdvice != null && state.dailyAdvisory != null)
                        _buildIrrigationAdvisoryCard(state.irrigationAdvice!, state.dailyAdvisory!),
                      const SizedBox(height: 16),

                      // Hourly Timeline Section
                      if (state.hourly.isNotEmpty) _buildHourlyForecast(state.hourly),
                      const SizedBox(height: 16),

                      // Daily Forecast Section
                      if (state.daily.isNotEmpty) _buildDailyForecast(state.daily),
                      const SizedBox(height: 16),

                      // Bento Stats Grid (UV, Wind, Humidity, Sunset)
                      if (state.current != null) _buildBentoGrid(state.current!),
                      const SizedBox(height: 32),
                    ],
                  ),
                ),
    );
  }

  Widget _buildAlertCard(dynamic alert) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.red.withOpacity(0.1),
        border: Border.all(color: Colors.red.withOpacity(0.25)),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.warning_amber_rounded, color: Colors.redAccent, size: 18),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  alert.title,
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.extrabold, color: Colors.redAccent),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: Colors.redAccent,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  alert.severity.toUpperCase(),
                  style: const TextStyle(fontSize: 8, fontWeight: FontWeight.black, color: Colors.white),
                ),
              )
            ],
          ),
          const SizedBox(height: 6),
          Text(
            alert.description,
            style: const TextStyle(fontSize: 11, color: Colors.white70),
          ),
          const SizedBox(height: 8),
          Text(
            'ACTION: ${alert.recommendedAction}',
            style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.orangeAccent),
          ),
        ],
      ),
    );
  }

  Widget _buildHeroWeatherCard(dynamic current) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF1E293B), Color(0xFF0F172A)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: Colors.white10),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                current.condition.toUpperCase(),
                style: const TextStyle(fontSize: 10, fontWeight: FontWeight.extrabold, color: Colors.greenAccent, letterSpacing: 1.5),
              ),
              const SizedBox(height: 6),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${current.temperature.toStringAsFixed(1)}',
                    style: const TextStyle(fontSize: 48, fontWeight: FontWeight.black, color: Colors.white),
                  ),
                  const Padding(
                    padding: EdgeInsets.only(top: 8.0),
                    child: Text('°C', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white70)),
                  )
                ],
              ),
              Text(
                'Feels Like ${current.feelsLike}°C',
                style: const TextStyle(fontSize: 11, color: Colors.white54, fontWeight: FontWeight.w500),
              ),
              const SizedBox(height: 4),
              Text(
                current.description,
                style: const TextStyle(fontSize: 12, color: Colors.white70),
              ),
            ],
          ),
          const Icon(Icons.cloud_queue, size: 64, color: Colors.greenAccent),
        ],
      ),
    );
  }

  Widget _buildIrrigationAdvisoryCard(dynamic advice, dynamic advisory) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF064E3B), Color(0xFF022C22)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: Colors.greenAccent.withOpacity(0.15)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'IRRIGATION DECISION SUITE',
                style: TextStyle(fontSize: 9, fontWeight: FontWeight.black, letterSpacing: 1.5, color: Colors.greenAccent),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.08),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  'CONFIDENCE: ${(advice.confidenceScore * 100).toInt()}%',
                  style: const TextStyle(fontSize: 8, fontWeight: FontWeight.bold, color: Colors.white70),
                ),
              )
            ],
          ),
          const SizedBox(height: 12),
          Text(
            advice.irrigateToday ? 'IRRIGATE TODAY' : advice.waitForRain ? 'WAIT FOR FORECASTED RAIN' : 'HOLD IRRIGATION',
            style: const TextStyle(fontSize: 18, fontWeight: FontWeight.black, color: Colors.white),
          ),
          const SizedBox(height: 6),
          Text(
            advice.reasoning,
            style: const TextStyle(fontSize: 12, color: Colors.white80, height: 1.4),
          ),
          const Divider(color: Colors.white10, height: 24),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              _buildAdvisorySubCell('RECOMMENDED WATER', advice.recommendedWaterQuantity),
              _buildAdvisorySubCell('BEST TIME TO APPLY', advice.bestTimeOfDay),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              _buildAdvisorySubCell('CHEMICAL SPRAY TIME', advisory.bestTimeToSpray),
              _buildAdvisorySubCell('THERMAL CANOPY RISK', advisory.heatRisk),
            ],
          )
        ],
      ),
    );
  }

  Widget _buildAdvisorySubCell(String label, String value) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(fontSize: 8, fontWeight: FontWeight.bold, color: Colors.white38)),
        const SizedBox(height: 2),
        Text(value, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.greenAccent)),
      ],
    );
  }

  Widget _buildHourlyForecast(List<dynamic> hourly) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          '24-Hour Timeline',
          style: TextStyle(fontSize: 13, fontWeight: FontWeight.extrabold, color: Colors.white70),
        ),
        const SizedBox(height: 8),
        SizedBox(
          height: 110,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            itemCount: hourly.length,
            itemBuilder: (context, idx) {
              final forecast = hourly[idx];
              return Container(
                width: 70,
                margin: const EdgeInsets.only(right: 8),
                padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.03),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Colors.white.withOpacity(0.05)),
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '${forecast.time.hour}:00',
                      style: const TextStyle(fontSize: 9, color: Colors.white38, fontWeight: FontWeight.bold),
                    ),
                    const Icon(Icons.opacity, size: 14, color: Colors.blueAccent),
                    Text(
                      '${forecast.temperature.toStringAsFixed(0)}°C',
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.black, color: Colors.white),
                    ),
                    Text(
                      '${forecast.rainProbability.toInt()}%',
                      style: const TextStyle(fontSize: 8, color: Colors.blueAccent, fontWeight: FontWeight.bold),
                    )
                  ],
                ),
              );
            },
          ),
        )
      ],
    );
  }

  Widget _buildDailyForecast(List<dynamic> daily) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          '7-Day Outlook',
          style: TextStyle(fontSize: 13, fontWeight: FontWeight.extrabold, color: Colors.white70),
        ),
        const SizedBox(height: 8),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white.withOpacity(0.02),
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: Colors.white.withOpacity(0.04)),
          ),
          child: ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: daily.length,
            separatorBuilder: (context, idx) => const Divider(color: Colors.white10, height: 16),
            itemBuilder: (context, idx) {
              final day = daily[idx];
              return Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Day ${idx + 1}',
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.white70),
                  ),
                  Row(
                    children: [
                      const Icon(Icons.umbrella, size: 14, color: Colors.blueAccent),
                      const SizedBox(width: 4),
                      Text('${day.rainProbability.toInt()}%', style: const TextStyle(fontSize: 11, color: Colors.white54)),
                    ],
                  ),
                  Text(
                    '${day.temperature.toStringAsFixed(0)}°C',
                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.black, color: Colors.white),
                  ),
                ],
              );
            },
          ),
        )
      ],
    );
  }

  Widget _buildBentoGrid(dynamic current) {
    return GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisSpacing: 10,
      mainAxisSpacing: 10,
      childAspectRatio: 1.4,
      children: [
        _bentoCard('Wind Velocity', '${current.windSpeed} km/h', 'Direction: ${current.windDirection}°', Icons.wind_power, Colors.greenAccent),
        _bentoCard('UV Radiation', '${current.uvIndex}', 'Index Level', Icons.sunny, Colors.orangeAccent),
        _bentoCard('Air Saturation', '${current.humidity}%', 'Canopy Moisture', Icons.water_drop, Colors.blueAccent),
        _bentoCard('Atmospheric', '${current.pressure} hPa', 'Barometric Index', Icons.compress, Colors.tealAccent),
      ],
    );
  }

  Widget _bentoCard(String title, String value, String subtitle, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.03),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Colors.white.withOpacity(0.06)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(title, style: const TextStyle(fontSize: 9, fontWeight: FontWeight.bold, color: Colors.white38)),
              Icon(icon, color: color, size: 14),
            ],
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(value, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.black, color: Colors.white)),
              const SizedBox(height: 2),
              Text(subtitle, style: TextStyle(fontSize: 8, fontWeight: FontWeight.bold, color: color)),
            ],
          )
        ],
      ),
    );
  }
}
