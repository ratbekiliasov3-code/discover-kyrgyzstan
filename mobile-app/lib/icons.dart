import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'theme.dart';

/// The same line icons as the website (24px grid, rounded strokes), so the app and the site read as one product.
const _paths = <String, String>{
  'tour': '<path d="M3 20l6-11 4 6 3-4 5 9z"/>',
  'stay': '<path d="M3 20v-7q9-9 18 0v7zM10 20v-5h4v5"/>',
  'guide': '<circle cx="12" cy="7" r="4"/><path d="M4 21c1-5 5-7 8-7s7 2 8 7"/>',
  'transfer': '<path d="M3 16V11l3-5h12l3 5v5zM3 11h18"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  'exp': '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  'rent': '<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.3-8.3M16 7l3 3"/>',
  'all': '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  'heart': '<path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.2 0 3.6 1.2 5.3 3.2 1.7-2 3.1-3.2 5.3-3.2 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/>',
  'user': '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 5-7 8-7s7 2 8 7"/>',
  'search': '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  'filters': '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  'trips': '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  'chevron': '<path d="m6 9 6 6 6-6"/>',
  'back': '<path d="M15 5l-7 7 7 7"/>',
};

class LineIcon extends StatelessWidget {
  const LineIcon(this.name, {super.key, this.size = 22, this.color = C.ink, this.fill = false});
  final String name;
  final double size;
  final Color color;
  final bool fill;

  @override
  Widget build(BuildContext context) {
    final hex = '#${(color.toARGB32() & 0xFFFFFF).toRadixString(16).padLeft(6, '0')}';
    final svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fill ? hex : 'none'}" stroke="$hex" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${_paths[name] ?? ''}</svg>';
    return SvgPicture.string(svg, width: size, height: size);
  }
}
