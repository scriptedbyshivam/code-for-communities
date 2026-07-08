import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../earth_engine/models/satellite_models.dart';
import '../../earth_engine/providers/earth_engine_providers.dart';
import '../../earth_engine/widgets/animated_legend.dart';
import '../../earth_engine/widgets/satellite_viewer.dart';
import '../../earth_engine/widgets/timeline_slider.dart';

class SatelliteOverviewPage extends ConsumerStatefulWidget {
  final String farmId;
  final List<List<double>> boundaryCoordinates;

  const SatelliteOverviewPage({
    Key? key,
    required this.farmId,
    required this.boundaryCoordinates,
  }) : super(key: key);

  @override
  ConsumerState<SatelliteOverviewPage> createState() => _SatelliteOverviewPageState();
}

class _SatelliteOverviewPageState extends ConsumerState<SatelliteOverviewPage> {
  String _selectedIndexType = 'NDVI'; // 'NDVI', 'NDWI', 'LST'

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(satelliteIntelligenceProvider.notifier).loadSatelliteIntelligence(
            boundingBox: widget.boundaryCoordinates,
            farmId: widget.farmId,
          );
    });
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(satelliteIntelligenceProvider);

    return Scaffold(
      backgroundColor: const Color(0xFF0C1910), // Deep brand-dark emerald background
      appBar: AppBar(
        title: const Text(
          'GEE Satellite Intelligence',
          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
        ),
        backgroundColor: Colors.transparent,
        elevation: 0,
        centerTitle: true,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Major Map Visualizer
            SatelliteViewer(
              image: state.latestImage,
              boundaryCoordinates: widget.boundaryCoordinates,
              isLoading: state.isLoading,
            ),
            const SizedBox(height: 16),

            // Toggle bar for different visual indexes
            _indexSelectorRow(),
            const SizedBox(height: 12),

            // Animated Spectrum Legend
            AnimatedLegend(indexType: _selectedIndexType),
            const SizedBox(height: 16),

            // Metrics Grid (NDVI, LST, Moisture, Clouds)
            if (state.isLoading)
              const Center(
                child: Padding(
                  padding: EdgeInsets.all(32.0),
                  child: CircularProgressIndicator(color: Colors.green),
                ),
              )
            else if (state.error != null)
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.red.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Text(
                  'Error loading data: ${state.error}',
                  style: const TextStyle(color: Colors.red, fontSize: 12),
                ),
              )
            else ...[
              _buildLargeHeroCard(state),
              const SizedBox(height: 16),
              _buildMetricsBentoGrid(state),
              const SizedBox(height: 20),
            ],

            // Timeline Navigation
            TimelineSlider(
              dates: [
                DateTime.now().subtract(const Duration(days: 14)),
                DateTime.now().subtract(const Duration(days: 7)),
                DateTime.now().subtract(const Duration(days: 1)),
              ],
              onDateSelected: (date) {
                ref.read(satelliteIntelligenceProvider.notifier).loadSatelliteIntelligence(
                      boundingBox: widget.boundaryCoordinates,
                      farmId: widget.farmId,
                    );
              },
            ),
            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }

  Widget _indexSelectorRow() {
    return Row(
      children: ['NDVI', 'NDWI', 'LST'].map((type) {
        final isSelected = _selectedIndexType == type;
        return Expanded(
          child: GestureDetector(
            onTap: () {
              setState(() {
                _selectedIndexType = type;
              });
            },
            child: Container(
              margin: const EdgeInsets.symmetric(horizontal: 4),
              padding: const EdgeInsets.symmetric(vertical: 10),
              decoration: BoxDecoration(
                color: isSelected ? Colors.green : Colors.white.withOpacity(0.06),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color: isSelected ? Colors.transparent : Colors.white10,
                ),
              ),
              child: Center(
                child: Text(
                  type,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: isSelected ? Colors.white : Colors.white70,
                  ),
                ),
              ),
            ),
          ),
        );
      }).toList(),
    );
  }

  Widget _buildLargeHeroCard(SatelliteIntelligenceState state) {
    final ndviVal = state.ndvi?.averageNDVI ?? 0.72;
    final status = state.ndvi?.status ?? 'Optimal';

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF1B4D2C), Color(0xFF112E1B)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: Colors.white12),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'FIELD VEGETATION INDEX',
                style: TextStyle(
                  fontSize: 9,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 1.5,
                  color: Colors.white54,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'NDVI: $ndviVal',
                style: const TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.black,
                  color: Colors.white,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'Condition: $status',
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.bold,
                  color: Colors.greenAccent,
                ),
              ),
            ],
          ),
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.08),
              shape: BoxShape.circle,
            ),
            child: const Center(
              child: Icon(Icons.eco, color: Colors.greenAccent, size: 28),
            ),
          )
        ],
      ),
    );
  }

  Widget _buildMetricsBentoGrid(SatelliteIntelligenceState state) {
    final moisture = state.ndwi?.averageNDWI ?? 0.24;
    final lst = state.lst?.averageLST ?? 28.4;
    final barePct = state.vegetation?.bareSoilPercentage ?? 18.0;
    final cloud = state.cloud?.cloudCoverPercentage ?? 2.4;

    return GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisSpacing: 12,
      mainAxisSpacing: 12,
      childAspectRatio: 1.3,
      children: [
        _bentoCard(
          'Soil Moisture',
          '${(moisture * 100).toStringAsFixed(0)}% NDWI',
          'Optimal Hydration',
          Icons.opacity,
          Colors.blueAccent,
        ),
        _bentoCard(
          'Surface Temp',
          '$lst°C',
          'Safe Canopy Range',
          Icons.thermostat,
          Colors.orangeAccent,
        ),
        _bentoCard(
          'Bare Ground',
          '$barePct%',
          'Dense Crop Canopy',
          Icons.grid_on,
          Colors.brown,
        ),
        _bentoCard(
          'Cloud Mask',
          '$cloud%',
          'Ultra-clear Vision',
          Icons.cloud_queue,
          Colors.tealAccent,
        ),
      ],
    );
  }

  Widget _bentoCard(String title, String value, String subtitle, IconData icon, Color accent) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.04),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: Colors.white.withOpacity(0.08)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                title,
                style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.white54),
              ),
              Icon(icon, color: accent, size: 16),
            ],
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                value,
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.black, color: Colors.white),
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                style: TextStyle(fontSize: 8, fontWeight: FontWeight.bold, color: accent),
              ),
            ],
          )
        ],
      ),
    );
  }
}
