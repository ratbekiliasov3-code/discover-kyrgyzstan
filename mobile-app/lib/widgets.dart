import 'dart:convert';
import 'dart:ui' show ImageFilter;
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'theme.dart';

const catIcons = <String, IconData>{
  'tour': Icons.terrain_outlined,
  'stay': Icons.cabin_outlined,
  'guide': Icons.person_outline,
  'transfer': Icons.directions_car_outlined,
  'exp': Icons.star_outline,
  'rent': Icons.vpn_key_outlined,
};

/// A photo from the web or one a partner uploaded (kept inside the offer as a data address).
class Photo extends StatelessWidget {
  const Photo(this.src, {super.key, this.fit = BoxFit.cover});
  final String src;
  final BoxFit fit;

  @override
  Widget build(BuildContext context) {
    final blank = Container(color: C.surface);
    if (src.startsWith('data:image')) {
      try {
        return Image.memory(base64Decode(src.substring(src.indexOf(',') + 1)), fit: fit, gaplessPlayback: true, errorBuilder: (_, _, _) => blank);
      } catch (_) {
        return blank;
      }
    }
    return CachedNetworkImage(imageUrl: src, fit: fit, fadeInDuration: const Duration(milliseconds: 150), placeholder: (_, _) => blank, errorWidget: (_, _, _) => blank);
  }
}

/// A small gold check mark with a label, used for offers the team has checked.
class Verified extends StatelessWidget {
  const Verified(this.label, {super.key});
  final String label;
  @override
  Widget build(BuildContext context) => Row(mainAxisSize: MainAxisSize.min, children: [
        const Icon(Icons.verified_outlined, size: 16, color: C.gold),
        const SizedBox(width: 4),
        Text(label, style: Theme.of(context).textTheme.labelSmall?.copyWith(color: C.ink)),
      ]);
}

class Stepper2 extends StatelessWidget {
  const Stepper2({super.key, required this.value, required this.onChanged, this.min = 1, this.max = 30});
  final int value, min, max;
  final ValueChanged<int> onChanged;
  @override
  Widget build(BuildContext context) {
    Widget b(IconData i, bool on, VoidCallback f) => SizedBox(
          width: 40,
          height: 40,
          child: IconButton(
            onPressed: on ? f : null,
            icon: Icon(i, size: 20),
            style: IconButton.styleFrom(side: const BorderSide(color: C.line), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10))),
          ),
        );
    return Row(mainAxisSize: MainAxisSize.min, children: [
      b(Icons.remove, value > min, () => onChanged(value - 1)),
      SizedBox(width: 44, child: Center(child: Text('$value', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontFeatures: const [FontFeature.tabularFigures()])))),
      b(Icons.add, value < max, () => onChanged(value + 1)),
    ]);
  }
}

/// A bottom sheet made of frosted glass: the page shows through it, blurred.
Future<T?> showGlassSheet<T>(BuildContext context, WidgetBuilder builder, {bool useSafeArea = false}) => showModalBottomSheet<T>(
      context: context,
      isScrollControlled: true,
      useSafeArea: useSafeArea,
      backgroundColor: Colors.transparent,
      elevation: 0,
      barrierColor: const Color(0x330E1A18),
      builder: (ctx) => ClipRRect(
        borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 22, sigmaY: 22),
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: .46),
              border: Border(top: BorderSide(color: Colors.white.withValues(alpha: .55))),
            ),
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              const SizedBox(height: 10),
              Container(width: 36, height: 4, decoration: BoxDecoration(color: const Color(0x4D0E1A18), borderRadius: BorderRadius.circular(2))),
              const SizedBox(height: 14),
              Flexible(child: builder(ctx)),
            ]),
          ),
        ),
      ),
    );
