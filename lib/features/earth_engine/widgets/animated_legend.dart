import 'package:flutter/material.dart';

class AnimatedLegend extends StatefulWidget {
  final String indexType; // 'NDVI', 'NDWI', 'LST'

  const AnimatedLegend({Key? key, required this.indexType}) : super(key: key);

  @override
  State<AnimatedLegend> createState() => _AnimatedLegendState();
}

class _AnimatedLegendState extends State<AnimatedLegend> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _pulseAnimation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 2),
    )..repeat(reverse: true);
    
    _pulseAnimation = Tween<double>(begin: 0.96, end: 1.04).animate(
      CurvedAnimation(parent: _controller, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  List<Color> _getGradient() {
    switch (widget.indexType) {
      case 'NDVI':
        return [Colors.brown, Colors.yellow, Colors.green, Colors.darkGreen];
      case 'NDWI':
        return [Colors.red, Colors.yellow, Colors.blue, Colors.blueAccent];
      case 'LST':
        return [Colors.blue, Colors.yellow, Colors.orange, Colors.red];
      default:
        return [Colors.grey, Colors.black];
    }
  }

  List<String> _getLabels() {
    switch (widget.indexType) {
      case 'NDVI':
        return ['Bare Soil (0.1)', 'Low Cover (0.3)', 'Optimal (0.6)', 'Dense Vigorous (0.9)'];
      case 'NDWI':
        return ['Dry (-0.1)', 'Moist (0.1)', 'Optimal (0.3)', 'High Water (0.5)'];
      case 'LST':
        return ['Cool (18°C)', 'Mild (24°C)', 'Warm (28°C)', 'Extreme (36°C)'];
      default:
        return ['Min', 'Max'];
    }
  }

  @override
  Widget build(BuildContext context) {
    final gradientColors = _getGradient();
    final labels = _getLabels();

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.9),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Colors.grey.withOpacity(0.15)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 10,
            offset: const Offset(0, 4),
          )
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            children: [
              ScaleTransition(
                scale: _pulseAnimation,
                child: Container(
                  width: 8,
                  height: 8,
                  decoration: const BoxDecoration(
                    color: Colors.green,
                    shape: BoxShape.circle,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '${widget.indexType} Visual Spectrum',
                style: const TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 1.2,
                  color: Colors.grey,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Container(
            height: 12,
            width: double.infinity,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(6),
              gradient: LinearGradient(
                colors: gradientColors,
              ),
            ),
          ),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: labels.map((label) {
              return Text(
                label,
                style: const TextStyle(
                  fontSize: 8,
                  fontWeight: FontWeight.w600,
                  color: Colors.black87,
                ),
              );
            }).toList(),
          ),
        ],
      ),
    );
  }
}

extension on Colors {
  static const Color darkGreen = Color(0xFF1B5E20);
}
