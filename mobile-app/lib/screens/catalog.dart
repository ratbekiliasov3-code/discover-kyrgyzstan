import 'package:flutter/material.dart';
import '../app.dart';
import '../config.dart';
import '../icons.dart';
import '../theme.dart';
import '../widgets.dart';
import 'auth.dart';
import 'offer.dart';

const _cats = ['tour', 'stay', 'guide', 'transfer', 'exp', 'rent'];
const _regions = ['issyk-kul', 'naryn', 'jalal-abad', 'chuy', 'other'];

class CatalogScreen extends StatefulWidget {
  const CatalogScreen({super.key});
  @override
  State<CatalogScreen> createState() => _CatalogState();
}

class _CatalogState extends State<CatalogScreen> {
  String q = '', cat = 'all', region = 'all', sort = 'rec';
  double maxPrice = 400;

  List<Offer> get results {
    final words = q.trim().toLowerCase();
    var r = app.offers.where((o) {
      if (cat != 'all' && o.cat != cat) return false;
      if (region != 'all' && o.region != region) return false;
      if (o.lowest > maxPrice) return false;
      if (words.isEmpty) return true;
      final hay = [for (final l in ['ru', 'en', 'ky']) ...[tr(o.title, l), tr(o.place, l)]].join(' ').toLowerCase();
      return hay.contains(words) || tr(o.desc, app.lang).toLowerCase().contains(words) || (o.regionName ?? '').toLowerCase().contains(words);
    }).toList();
    if (sort == 'low') r.sort((a, b) => a.lowest.compareTo(b.lowest));
    if (sort == 'high') r.sort((a, b) => b.lowest.compareTo(a.lowest));
    return r;
  }

  bool get filtered => region != 'all' || maxPrice < 400 || sort != 'rec';

  void openFilters() => showModalBottomSheet(
        context: context,
        isScrollControlled: true,
        backgroundColor: C.bg,
        showDragHandle: true,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
        builder: (_) => _Filters(
          region: region, maxPrice: maxPrice, sort: sort,
          onApply: (r, m, s) => setState(() { region = r; maxPrice = m; sort = s; }),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final items = results;
    final tt = Theme.of(context).textTheme;
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          color: C.lake,
          onRefresh: app.loadLive,
          child: CustomScrollView(
            keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
            slivers: [
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 8, 12, 0),
                  child: Row(children: [
                    const Wordmark(),
                    const Spacer(),
                    const _LangMenu(),
                    const AccountButton(),
                  ]),
                ),
              ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
                  child: _Banner(),
                ),
              ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 28, 20, 12),
                  child: Text(app.t('home.whereToGo'), style: tt.titleLarge),
                ),
              ),
              SliverToBoxAdapter(
                child: SizedBox(
                  height: 176,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    children: [
                      for (final r in _tiles)
                        Padding(
                          padding: const EdgeInsets.only(right: 12),
                          child: _RegionTile(r, region == r, app.offers.where((o) => o.region == r).length, () => setState(() => region = region == r ? 'all' : r)),
                        ),
                    ],
                  ),
                ),
              ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 24, 20, 0),
                  child: TextField(
                    onChanged: (v) => setState(() => q = v),
                    textInputAction: TextInputAction.search,
                    decoration: InputDecoration(hintText: app.t('explore.searchPh'), prefixIcon: const Padding(padding: EdgeInsets.all(14), child: LineIcon('search', size: 20, color: C.mute))),
                  ),
                ),
              ),
              SliverToBoxAdapter(
                child: SizedBox(
                  height: 64,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
                    children: [
                      for (final c in ['all', ..._cats]) Padding(padding: const EdgeInsets.only(right: 8), child: _Chip(c, cat == c, () => setState(() => cat = c))),
                    ],
                  ),
                ),
              ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 0, 12, 8),
                  child: Row(children: [
                    Text('${items.length} ${app.plural(items.length, 'offer')}', style: tt.bodyMedium),
                    const Spacer(),
                    TextButton.icon(
                      onPressed: openFilters,
                      icon: LineIcon('filters', size: 18, color: filtered ? C.lake : C.ink),
                      label: Text(app.t('explore.filters'), style: tt.labelLarge?.copyWith(fontSize: 14, color: filtered ? C.lake : C.ink)),
                    ),
                  ]),
                ),
              ),
              if (items.isEmpty)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(20, 40, 20, 0),
                    child: Column(children: [
                      Text(app.t('explore.emptyH'), style: tt.titleLarge),
                      const SizedBox(height: 8),
                      Text(app.t('explore.emptyP'), style: tt.bodyMedium, textAlign: TextAlign.center),
                    ]),
                  ),
                )
              else
                SliverList.separated(
                  itemCount: items.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 24),
                  itemBuilder: (_, i) => OfferCard(items[i]),
                ),
              const SliverToBoxAdapter(child: SizedBox(height: 40)),
            ],
          ),
        ),
      ),
    );
  }
}

class _Chip extends StatelessWidget {
  const _Chip(this.cat, this.on, this.onTap);
  final String cat;
  final bool on;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14),
          decoration: BoxDecoration(
            color: on ? C.ink : C.bg,
            border: Border.all(color: on ? C.ink : C.line),
            borderRadius: BorderRadius.circular(20),
          ),
          child: Row(children: [
            ...[LineIcon(cat, size: 16, color: on ? Colors.white : C.mute), const SizedBox(width: 6)],
            Text(cat == 'all' ? app.t('explore.all') : app.t('cats.$cat'),
                style: Theme.of(context).textTheme.labelLarge?.copyWith(fontSize: 14, color: on ? Colors.white : C.ink)),
          ]),
        ),
      );
}

class OfferCard extends StatelessWidget {
  const OfferCard(this.o, {super.key});
  final Offer o;
  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final from = o.seasonPrice.isNotEmpty && o.lowest < o.price;
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => OfferScreen(o))),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 20),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(20),
            child: Stack(children: [
            AspectRatio(aspectRatio: 4 / 3, child: o.photos.isEmpty ? Container(color: C.surface, child: Center(child: LineIcon(o.cat, size: 40, color: C.mute))) : Photo(o.photos.first)),
            Positioned(left: 12, bottom: 12, child: _Pill(app.regionLabel(o))),
            Positioned(right: 10, top: 10, child: HeartButton(o.id)),
            ]),
          ),
          const SizedBox(height: 12),
          Text('${app.t('cats.${o.cat}')} · ${tr(o.place, app.lang)}', style: tt.bodyMedium, maxLines: 1, overflow: TextOverflow.ellipsis),
          const SizedBox(height: 4),
          Text(tr(o.title, app.lang), style: tt.titleMedium, maxLines: 2, overflow: TextOverflow.ellipsis),
          const SizedBox(height: 8),
          Row(children: [
            Text('${from ? '${app.t('explore.up', {'n': ''}).trim()} ' : ''}${app.money(o.lowest)}', style: tt.titleLarge?.copyWith(fontSize: 20, fontFeatures: const [FontFeature.tabularFigures()])),
            const SizedBox(width: 6),
            Text(app.t('units.${o.unit}'), style: tt.bodyMedium),
            const Spacer(),
            if (o.verified) Verified(app.t('ver.verified')) else if (o.partner) Text(app.t('extra.fresh'), style: tt.labelSmall),
          ]),
        ]),
      ),
    );
  }
}

class _LangMenu extends StatelessWidget {
  const _LangMenu();
  @override
  Widget build(BuildContext context) => PopupMenuButton<String>(
        onSelected: app.setLang,
        color: C.bg,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        itemBuilder: (_) => const [
          PopupMenuItem(value: 'ru', child: Text('Русский')),
          PopupMenuItem(value: 'en', child: Text('English')),
          PopupMenuItem(value: 'ky', child: Text('Кыргызча')),
        ],
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
          child: Row(children: [
            Text(app.lang.toUpperCase(), style: Theme.of(context).textTheme.labelLarge?.copyWith(fontSize: 14)),
            const LineIcon('chevron', size: 16, color: C.mute),
          ]),
        ),
      );
}

class _Filters extends StatefulWidget {
  const _Filters({required this.region, required this.maxPrice, required this.sort, required this.onApply});
  final String region, sort;
  final double maxPrice;
  final void Function(String, double, String) onApply;
  @override
  State<_Filters> createState() => _FiltersState();
}

class _FiltersState extends State<_Filters> {
  late String region = widget.region, sort = widget.sort;
  late double maxPrice = widget.maxPrice;

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    Widget group(String title, Widget child) => Padding(
          padding: const EdgeInsets.only(bottom: 20),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(title, style: tt.titleMedium), const SizedBox(height: 12), child]),
        );
    Widget pill(String label, bool on, VoidCallback f) => ChoiceChip(
          label: Text(label),
          selected: on,
          onSelected: (_) => setState(f),
          showCheckmark: false,
          selectedColor: C.ink,
          backgroundColor: C.bg,
          side: BorderSide(color: on ? C.ink : C.line),
          labelStyle: tt.labelLarge?.copyWith(fontSize: 14, color: on ? Colors.white : C.ink),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        );
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 0, 20, 20 + MediaQuery.of(context).viewPadding.bottom),
      child: SingleChildScrollView(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          group(app.t('explore.region'), Wrap(spacing: 8, runSpacing: 8, children: [
            for (final r in ['all', ..._regions]) pill(app.t('regions.$r'), region == r, () => region = r),
          ])),
          group('${app.t('explore.maxPrice')}: ${app.money(maxPrice)}', Slider(
            value: maxPrice, min: 20, max: 400, divisions: 38, activeColor: C.lake, inactiveColor: C.line,
            onChanged: (v) => setState(() => maxPrice = v),
          )),
          group(app.t('explore.sort'), Wrap(spacing: 8, runSpacing: 8, children: [
            for (final s in [('rec', 'explore.sortRec'), ('low', 'explore.sortLow'), ('high', 'explore.sortHigh')]) pill(app.t(s.$2), sort == s.$1, () => sort = s.$1),
          ])),
          Row(children: [
            Expanded(child: OutlinedButton(onPressed: () => setState(() { region = 'all'; maxPrice = 400; sort = 'rec'; }), child: Text(app.t('explore.reset')))),
            const SizedBox(width: 12),
            Expanded(child: FilledButton(onPressed: () { widget.onApply(region, maxPrice, sort); Navigator.pop(context); }, child: Text(app.t('home.search')))),
          ]),
        ]),
      ),
    );
  }
}

const _tiles = ['issyk-kul', 'naryn', 'jalal-abad', 'chuy'];
const _tilePhoto = {'issyk-kul': 'issyk-kul', 'naryn': 'song-kul', 'jalal-abad': 'arslanbob', 'chuy': 'ala-archa'};

/// Logo as on the site: the name with a green dot.
class Wordmark extends StatelessWidget {
  const Wordmark({super.key});
  @override
  Widget build(BuildContext context) {
    final st = Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600, letterSpacing: -0.3);
    return Text.rich(TextSpan(style: st, children: [
      const TextSpan(text: 'discover'),
      TextSpan(text: '\u2022', style: st?.copyWith(color: C.lake)),
      const TextSpan(text: 'kyrgyzstan'),
    ]));
  }
}

/// The one bright moment of the first screen: the lake, with the promise written on a calm part of the photo.
class _Banner extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    return ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: SizedBox(
        height: 232,
        child: Stack(fit: StackFit.expand, children: [
          const Photo('$siteUrl/photos/ala-kul.jpg'),
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x00081412), Color(0x33081412), Color(0xCC081412)], stops: [0.2, 0.55, 1]),
            ),
          ),
          Positioned(
            left: 20, right: 20, bottom: 20,
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
              Text(app.t('home.h1'), style: tt.headlineSmall?.copyWith(color: Colors.white, fontSize: 24)),
              const SizedBox(height: 6),
              Text(app.t('home.sub'), style: tt.bodyMedium?.copyWith(color: Colors.white.withValues(alpha: .86))),
            ]),
          ),
        ]),
      ),
    );
  }
}

class _RegionTile extends StatelessWidget {
  const _RegionTile(this.region, this.on, this.count, this.onTap);
  final String region;
  final bool on;
  final int count;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 150),
        width: 132,
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(20), border: Border.all(color: on ? C.lake : Colors.transparent, width: 2)),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(on ? 18 : 20),
          child: Stack(fit: StackFit.expand, children: [
            Photo('$siteUrl/photos/${_tilePhoto[region]}.jpg'),
            const DecoratedBox(
              decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x00081412), Color(0xCC081412)], stops: [0.35, 1])),
            ),
            Positioned(
              left: 12, right: 12, bottom: 12,
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                Text(app.t('regionShort.$region'), style: tt.titleSmall?.copyWith(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w600), maxLines: 2, overflow: TextOverflow.ellipsis),
                const SizedBox(height: 2),
                Text('$count ${app.plural(count, 'offer')}', style: tt.bodySmall?.copyWith(color: Colors.white.withValues(alpha: .8)), maxLines: 1),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}

class _Pill extends StatelessWidget {
  const _Pill(this.text);
  final String text;
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(color: Colors.white.withValues(alpha: .94), borderRadius: BorderRadius.circular(12)),
        child: Text(text, style: Theme.of(context).textTheme.labelSmall?.copyWith(color: C.ink)),
      );
}

/// Round heart on a photo: keeps an offer in the Saved tab.
class HeartButton extends StatelessWidget {
  const HeartButton(this.id, {super.key});
  final String id;
  @override
  Widget build(BuildContext context) => ListenableBuilder(listenable: app, builder: (context, _) => _heart());

  Widget _heart() {
    final on = app.isSaved(id);
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => app.toggleSaved(id),
      child: Container(
        width: 36, height: 36,
        decoration: BoxDecoration(color: Colors.white.withValues(alpha: .94), shape: BoxShape.circle),
        child: Center(child: LineIcon('heart', size: 18, color: on ? C.lake : C.ink, fill: on)),
      ),
    );
  }
}
