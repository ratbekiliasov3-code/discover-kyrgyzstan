import 'dart:ui' show ImageFilter;
import 'package:flutter/material.dart';
import '../app.dart';
import '../icons.dart';
import '../theme.dart';
import '../widgets.dart';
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
  final scroll = ScrollController();
  final chipsKey = GlobalKey();
  final stuck = ValueNotifier<bool>(false);

  @override
  void initState() {
    super.initState();
    scroll.addListener(_watchChips);
  }

  @override
  void dispose() {
    scroll.dispose();
    stuck.dispose();
    super.dispose();
  }

  /// The category row leaves the page at the top: from then on a glass copy of it stays over the list.
  void _watchChips() {
    _checkChips();
    // The row is laid out after the scroll event, so look again once the frame is done.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _checkChips();
    });
  }

  void _checkChips() {
    final box = chipsKey.currentContext?.findRenderObject() as RenderBox?;
    if (box == null || !box.attached) {
      // The in-page row is far above the screen and not built any more.
      stuck.value = scroll.hasClients && scroll.offset > 0;
      return;
    }
    final top = box.localToGlobal(Offset.zero).dy;
    final inset = MediaQuery.of(context).padding.top;
    stuck.value = top < inset - 0.5;
  }

  Widget chipsRow() => ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
        children: [
          for (final c in ['all', ..._cats]) Padding(padding: const EdgeInsets.only(right: 8), child: _Chip(c, cat == c, () => setState(() => cat = c))),
        ],
      );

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

  void openFilters() => showGlassSheet(
        context,
        (_) => _Filters(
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
        child: Stack(children: [
        RefreshIndicator(
          color: C.lake,
          onRefresh: app.loadLive,
          child: CustomScrollView(
            controller: scroll,
            keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
            slivers: [
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 12, 12, 0),
                  child: Row(children: [
                    Text('discover·kyrgyzstan', style: tt.titleMedium?.copyWith(fontWeight: FontWeight.w600)),
                    const Spacer(),
                    const _LangMenu(),
                  ]),
                ),
              ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
                  child: Text(app.t('home.h1'), style: tt.headlineMedium),
                ),
              ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 0),
                  child: TextField(
                    onChanged: (v) => setState(() => q = v),
                    textInputAction: TextInputAction.search,
                    decoration: InputDecoration(hintText: app.t('explore.searchPh'), prefixIcon: const Icon(Icons.search, size: 20, color: C.mute)),
                  ),
                ),
              ),
              SliverToBoxAdapter(child: SizedBox(key: chipsKey, height: 64, child: chipsRow())),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 0, 12, 8),
                  child: Row(children: [
                    Text('${items.length} ${app.plural(items.length, 'offer')}', style: tt.bodyMedium),
                    const Spacer(),
                    TextButton.icon(
                      onPressed: openFilters,
                      icon: Icon(Icons.tune, size: 18, color: filtered ? C.lake : C.ink),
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
              const SliverToBoxAdapter(child: SizedBox(height: 120)),
            ],
          ),
        ),
        Positioned(
          top: 0, left: 0, right: 0,
          child: ValueListenableBuilder<bool>(
            valueListenable: stuck,
            builder: (_, on, _) => on
                ? ClipRect(
                    child: BackdropFilter(
                      filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
                      child: Container(
                        height: 64,
                        decoration: BoxDecoration(color: Colors.white.withValues(alpha: .16), border: Border(bottom: BorderSide(color: Colors.white.withValues(alpha: .5)))),
                        child: chipsRow(),
                      ),
                    ),
                  )
                : const SizedBox.shrink(),
          ),
        ),
        ]),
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
            if (cat != 'all') ...[Icon(catIcons[cat], size: 16, color: on ? Colors.white : C.mute), const SizedBox(width: 6)],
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
            borderRadius: BorderRadius.circular(16),
            child: Stack(children: [
              AspectRatio(aspectRatio: 4 / 3, child: o.photos.isEmpty ? Container(color: C.surface, child: Icon(catIcons[o.cat], size: 40, color: C.mute)) : Photo(o.photos.first)),
              Positioned(right: 10, top: 10, child: HeartButton(o.id)),
            ]),
          ),
          const SizedBox(height: 12),
          Text('${app.t('cats.${o.cat}')} · ${tr(o.place, app.lang)}', style: tt.bodyMedium),
          const SizedBox(height: 4),
          Text(tr(o.title, app.lang), style: tt.titleMedium, maxLines: 2, overflow: TextOverflow.ellipsis),
          const SizedBox(height: 8),
          Row(children: [
            Text('${from ? '${app.t('explore.up', {'n': ''}).trim()} ' : ''}${app.money(o.lowest)}', style: tt.titleMedium?.copyWith(fontWeight: FontWeight.w600)),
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
            const Icon(Icons.expand_more, size: 18, color: C.mute),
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
