import 'package:flutter/material.dart';
import '../models/satellite_models.dart';

class SatelliteViewer extends StatelessWidget {
  final SatelliteImageModel? image;
  final List<List<double>> boundaryCoordinates;
  final bool isLoading;

  const SatelliteViewer({
    Key? key,
    required this.image,
    required this.boundaryCoordinates,
    required this.isLoading,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return AspectRatio(
      aspectRatio: 1.5,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(32),
        child: Stack(
          children: [
            // Base Satellite Map or Loading Spinner
            if (isLoading || image == null)
              Container(
                color: Colors.grey.shade900,
                child: const Center(
                  child: CircularProgressIndicator(
                    valueColor: AlwaysStoppedAnimation<Color>(Colors.green),
                  ),
                ),
              )
            else
              Positioned.fill(
                child: Image.network(
                  image!.imageUrl,
                  fit: BoxFit.cover,
                  errorBuilder: (context, error, stackTrace) {
                    return Container(
                      color: Colors.grey.shade800,
                      child: const Center(
                        child: Icon(Icons.broken_image, color: Colors.white24, size: 48),
                      ),
                    );
                  },
                ),
              ),
            
            // Boundary Overlay Shape
            if (!isLoading && image != null)
              Positioned.fill(
                child: CustomPaint(
                  painter: _BoundaryPainter(boundaryCoordinates),
                ),
              ),

            // Top Status Panel
            if (image != null)
              Positioned(
                top: 16,
                left: 16,
                right: 16,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: Colors.black.withOpacity(0.65),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: Colors.white12),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.gps_fixed, color: Colors.green, size: 12),
                          const SizedBox(width: 6),
                          Text(
                            image!.id.split('/').last,
                            style: const TextStyle(
                              fontSize: 9,
                              fontFamily: 'monospace',
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: Colors.black.withOpacity(0.65),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: Colors.white12),
                      ),
                      child: Text(
                        'Cloud: ${image!.cloudCoverPercentage}%',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.bold,
                          color: image!.cloudCoverPercentage < 10 ? Colors.green : Colors.amber,
                        ),
                      ),
                    ),
                  ],
                ),
              ),

            // Navigation Zoom Controllers Overlay
            Positioned(
              bottom: 16,
              right: 16,
              child: Column(
                children: [
                  _zoomButton(Icons.add),
                  const SizedBox(height: 8),
                  _zoomButton(Icons.remove),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _zoomButton(IconData icon) {
    return Container(
      width: 36,
      height: 36,
      decoration: BoxDecoration(
        color: Colors.black.withOpacity(0.7),
        shape: BoxShape.circle,
        border: Border.all(color: Colors.white10),
      ),
      child: Center(
        child: Icon(icon, color: Colors.white, size: 18),
      ),
    );
  }
}

class _BoundaryPainter extends CustomPainter {
  final List<List<double>> boundary;

  _BoundaryPainter(this.boundary);

  @override
  void paint(Canvas canvas, Size size) {
    if (boundary.length < 3) return;

    final paint = Paint()
      ..color = Colors.green.withOpacity(0.25)
      ..style = PaintingStyle.fill;

    final borderPaint = Paint()
      ..color = Colors.green
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3.0;

    final path = Path();
    
    // Scale coordinate points to match the Canvas dimensions
    double minX = boundary.map((p) => p[0]).reduce((a, b) => a < b ? a : b);
    double maxX = boundary.map((p) => p[0]).reduce((a, b) => a > b ? a : b);
    double minY = boundary.map((p) => p[1]).reduce((a, b) => a < b ? a : b);
    double maxY = boundary.map((p) => p[1]).reduce((a, b) => a > b ? a : b);

    double scaleX(double x) {
      if (maxX == minX) return size.width / 2;
      return 30 + ((x - minX) / (maxX - minX)) * (size.width - 60);
    }

    double scaleY(double y) {
      if (maxY == minY) return size.height / 2;
      return 30 + ((y - minY) / (maxY - minY)) * (size.height - 60);
    }

    path.moveTo(scaleX(boundary[0][0]), scaleY(boundary[0][1]));
    for (int i = 1; i < boundary.length; i++) {
      path.lineTo(scaleX(boundary[i][0]), scaleY(boundary[i][1]));
    }
    path.close();

    canvas.drawPath(path, paint);
    canvas.drawPath(path, borderPaint);
  }

  @override
  bool shouldRepaint(covariant _BoundaryPainter oldDelegate) => true;
}
