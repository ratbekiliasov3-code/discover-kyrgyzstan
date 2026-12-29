import 'package:flutter/material.dart';
import '../app.dart';
import '../icons.dart';
import '../theme.dart';
import '../widgets.dart';
import 'booking.dart';

class OfferScreen extends StatefulWidget {
  const OfferScreen(this.o, {super.key});
  final Offer o;
  @override
  State<OfferScreen> createState() => _OfferScreenState();
}

class _OfferScreenState extends State<OfferScreen> {
  int page = 0;

  Offer get o => widget.o;

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final l = app.lang;
    final months = app.list('months');
    final allYear = o.season.length == 12;
    final season = allYear ? app.t('common.allYear') : o.season.map((m) => months[m]).join(', ');
    final inc = trList(o.inc, l), exc = trList(o.exc, l), itin = trList(o.itin, l);
    Widget fact(String k, String v) => Padding(
          padding: const EdgeInsets.symmetric(vertical: 10),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            SizedBox(width: 120, child: Text(k, style: tt.bodyMedium)),
            Expanded(child: Text(v, style: tt.bodyLarge?.copyWith(fontSize: 15))),
          ]),
        );
    Widget section(String title, List<Widget> children) => Padding(
          padding: const EdgeInsets.only(top: 32),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(title, style: tt.titleLarge), const SizedBox(height: 12), ...children]),
        );
    return Scaffold(
      body: Stack(children: [
        ListView(padding: EdgeInsets.zero, children: [
          Stack(children: [
            SizedBox(
              height: 340,
              child: o.photos.isEmpty
                  ? Container(color: C.surface, child: Center(child: LineIcon(o.cat, size: 48, color: C.mute)))
                  : PageView.builder(itemCount: o.photos.length, onPageChanged: (i) => setState(() => page = i), itemBuilder: (_, i) => Photo(o.photos[i])),
            ),
            if (o.photos.length > 1)
              Positioned(
                right: 16, bottom: 16,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(color: Colors.black.withValues(alpha: .55), borderRadius: BorderRadius.circular(12)),
                  child: Text('${page + 1} / ${o.photos.length}', style: const TextStyle(color: Colors.white, fontSize: 13)),
                ),
              ),
          ]),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 140),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('${app.t('cats.${o.cat}')} · ${tr(o.place, l)}, ${app.regionLabel(o)}', style: tt.bodyMedium),
              const SizedBox(height: 8),
              Text(tr(o.title, l), style: tt.headlineMedium?.copyWith(fontSize: 26)),
              const SizedBox(height: 12),
              if (o.verified) Verified(app.t('ver.verified')) else Text(app.t('extra.fresh'), style: tt.labelSmall),
              const SizedBox(height: 16),
              const Divider(height: 1),
              if (o.days != null) fact(app.t('trips.duration'), '${o.days} ${app.plural(o.days!, 'day')}'),
              fact(app.t('listing.season'), season),
              if (o.lang.isNotEmpty) fact(app.t('listing.languages'), o.lang),
              if (o.groupMin != null && o.groupMax != null && o.groupMax! > 1) fact(app.t('offer.group'), app.t('offer.groupOf', {'a': o.groupMin!, 'b': o.groupMax!})),
              if (o.difficulty != null) fact(app.t('fin2.difficulty'), app.t('fin2.diff.${o.difficulty}')),
              if (o.cancel != null) fact(app.t('fin2.rule'), app.t('fin2.ruleName.${o.cancel}')),
              const Divider(height: 1),
              const SizedBox(height: 20),
              Text(tr(o.desc, l), style: tt.bodyLarge),
              if (inc.isNotEmpty)
                section(app.t('listing.included'), [
                  for (final x in inc)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        const Padding(padding: EdgeInsets.only(top: 3), child: Icon(Icons.check, size: 18, color: C.lake)),
                        const SizedBox(width: 10),
                        Expanded(child: Text(x, style: tt.bodyLarge)),
                      ]),
                    ),
                ]),
              if (exc.isNotEmpty)
                section(app.t('offer.notIncluded'), [
                  for (final x in exc)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        const Padding(padding: EdgeInsets.only(top: 3), child: Icon(Icons.close, size: 18, color: C.mute)),
                        const SizedBox(width: 10),
                        Expanded(child: Text(x, style: tt.bodyLarge)),
                      ]),
                    ),
                ]),
              if (o.extras.isNotEmpty)
                section(app.t('offer.extras'), [
                  for (final x in o.extras)
                    Padding(padding: const EdgeInsets.only(bottom: 8), child: Text('${tr(x.name, l)} · ${app.money(x.price)} ${app.t('offer.extraPer')}', style: tt.bodyLarge)),
                ]),
              if (itin.isNotEmpty)
                section(app.t('listing.dayByDay'), [
                  for (var i = 0; i < itin.length; i++)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 14),
                      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        SizedBox(width: 72, child: Text(app.t('listing.day', {'n': i + 1}), style: tt.labelLarge?.copyWith(color: C.lake, fontSize: 14))),
                        Expanded(child: Text(itin[i], style: tt.bodyLarge)),
                      ]),
                    ),
                ]),
              section(app.t('listing.host'), [
                Row(children: [
                  CircleAvatar(radius: 24, backgroundColor: C.lake, child: Text(o.host.isEmpty ? '?' : o.host[0], style: const TextStyle(color: Colors.white, fontSize: 18))),
                  const SizedBox(width: 14),
                  Expanded(child: Text(o.host, style: tt.titleMedium)),
                ]),
              ]),
            ]),
          ),
        ]),
        Positioned(
          top: MediaQuery.of(context).padding.top + 8, left: 12,
          child: Material(
            color: Colors.white,
            shape: const CircleBorder(),
            elevation: 1,
            child: IconButton(onPressed: () => Navigator.pop(context), icon: const Icon(Icons.arrow_back, size: 20, color: C.ink)),
          ),
        ),
        Positioned(
          left: 0, right: 0, bottom: 0,
          child: Container(
            padding: EdgeInsets.fromLTRB(20, 12, 20, 12 + MediaQuery.of(context).viewPadding.bottom),
            decoration: const BoxDecoration(color: C.bg, border: Border(top: BorderSide(color: C.line))),
            child: Row(children: [
              Expanded(
                child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(app.money(o.lowest), style: tt.titleLarge),
                  Text(app.t('units.${o.unit}'), style: tt.bodyMedium),
                ]),
              ),
              SizedBox(width: 180, child: FilledButton(onPressed: () => showBooking(context, o), child: Text(app.t('listing.reserve')))),
            ]),
          ),
        ),
      ]),
    );
  }
}
