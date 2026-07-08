import 'package:flutter/material.dart';

class TimelineSlider extends StatefulWidget {
  final List<DateTime> dates;
  final Function(DateTime) onDateSelected;

  const TimelineSlider({
    Key? key,
    required this.dates,
    required this.onDateSelected,
  }) : super(key: key);

  @override
  State<TimelineSlider> createState() => _TimelineSliderState();
}

class _TimelineSliderState extends State<TimelineSlider> {
  int _currentIndex = 0;

  @override
  Widget build(BuildContext context) {
    if (widget.dates.isEmpty) return const SizedBox.shrink();
    
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.9),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: Colors.grey.withOpacity(0.1)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Satellite Historic Timeline',
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  color: Colors.black87,
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: Colors.green.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  '${widget.dates[_currentIndex].day}/${widget.dates[_currentIndex].month}/${widget.dates[_currentIndex].year}',
                  style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.bold,
                    color: Colors.green,
                  ),
                ),
              ),
            ],
          ),
          SliderTheme(
            data: SliderTheme.of(context).copyWith(
              activeTrackColor: Colors.green,
              inactiveTrackColor: Colors.green.withOpacity(0.15),
              thumbColor: Colors.green,
              overlayColor: Colors.green.withOpacity(0.2),
              valueIndicatorColor: Colors.green,
              thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 8.0),
              overlayShape: const RoundSliderOverlayShape(overlayRadius: 16.0),
            ),
            child: Slider(
              value: _currentIndex.toDouble(),
              min: 0,
              max: (widget.dates.length - 1).toDouble(),
              divisions: widget.dates.length - 1,
              onChanged: (val) {
                setState(() {
                  _currentIndex = val.round();
                });
                widget.onDateSelected(widget.dates[_currentIndex]);
              },
            ),
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Oldest (${widget.dates.first.day}/${widget.dates.first.month})',
                style: TextStyle(fontSize: 8, color: Colors.grey.shade600),
              ),
              Text(
                'Latest (${widget.dates.last.day}/${widget.dates.last.month})',
                style: TextStyle(fontSize: 8, color: Colors.grey.shade600, fontWeight: FontWeight.bold),
              ),
            ],
          )
        ],
      ),
    );
  }
}
