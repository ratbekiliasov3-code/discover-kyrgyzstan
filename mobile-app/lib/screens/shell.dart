import 'dart:ui' show ImageFilter;
import 'package:flutter/material.dart';
import '../app.dart';
import '../icons.dart';
import '../theme.dart';
import 'account.dart';
import 'auth.dart';
import 'catalog.dart';
import 'pay.dart';

/// The three tabs at the bottom, as on the website's phone layout.
class Shell extends StatefulWidget {
  const Shell({super.key});
  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  int tab = 0;

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    Widget item(int i, Widget Function(bool on) icon, String label) {
      final on = tab == i;
      return Expanded(
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () => setState(() => tab = i),
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            icon(on),
            const SizedBox(height: 4),
            Text(label, style: tt.labelSmall?.copyWith(color: on ? C.lake : const Color(0xFF2E3B39), fontWeight: on ? FontWeight.w600 : FontWeight.w500)),
          ]),
        ),
      );
    }

    return Scaffold(
      extendBody: true,
      body: IndexedStack(index: tab, children: const [CatalogScreen(), SavedScreen(), TripsScreen(), AccountScreen()]),
      bottomNavigationBar: ClipRect(
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 22, sigmaY: 22),
          child: DecoratedBox(
            decoration: BoxDecoration(color: Colors.white.withValues(alpha: .12), border: Border(top: BorderSide(color: Colors.white.withValues(alpha: .5)))),
            child: SafeArea(
              top: false,
              child: SizedBox(
                height: 64,
                child: Row(children: [
                  item(0, (on) => LineIcon('all', size: 24, color: on ? C.lake : const Color(0xFF2E3B39)), app.t('nav.explore')),
                  item(1, (on) => LineIcon('heart', size: 24, color: on ? C.lake : const Color(0xFF2E3B39)), app.t('nav.saved')),
                  item(2, (on) => LineIcon('trips', size: 24, color: on ? C.lake : const Color(0xFF2E3B39)), app.t('nav.tripsShort')),
                  Expanded(
                    child: ListenableBuilder(
                      listenable: app,
                      builder: (context, _) {
                        final u = app.user;
                        final name = (u?.userMetadata?['name'] ?? '').toString().trim();
                        final on = tab == 3 && u != null;
                        final who = name.isNotEmpty ? name : (u?.email ?? '');
                        return GestureDetector(
                          behavior: HitTestBehavior.opaque,
                          // A guest gets the half-page sign-in sheet over the screen they are on; a signed-in person gets the profile.
                          onTap: () => u == null ? showAuth(context) : setState(() => tab = 3),
                          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                            u == null
                                ? LineIcon('user', size: 24, color: on ? C.lake : const Color(0xFF2E3B39))
                                : Container(
                                    width: 26, height: 26,
                                    decoration: BoxDecoration(color: C.lake, shape: BoxShape.circle, border: Border.all(color: on ? C.ink : Colors.transparent, width: 1.5)),
                                    child: Center(child: Text(who.characters.first.toUpperCase(), style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w600))),
                                  ),
                            const SizedBox(height: 4),
                            Text(u == null ? app.t('nav.login') : profileLabel(), style: tt.labelSmall?.copyWith(color: on ? C.lake : const Color(0xFF2E3B39), fontWeight: on ? FontWeight.w600 : FontWeight.w500)),
                          ]),
                        );
                      },
                    ),
                  ),
                ]),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class SavedScreen extends StatelessWidget {
  const SavedScreen({super.key});
  @override
  Widget build(BuildContext context) => ListenableBuilder(listenable: app, builder: (context, _) => _body(context));

  Widget _body(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final items = app.offers.where((o) => app.isSaved(o.id)).toList();
    return SafeArea(
      bottom: false,
      child: ListView(padding: const EdgeInsets.only(bottom: 112), children: [
        Padding(padding: const EdgeInsets.fromLTRB(20, 20, 20, 16), child: Text(app.t('nav.saved'), style: tt.headlineMedium)),
        if (items.isEmpty)
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 24, 20, 0),
            child: Column(children: [
              const LineIcon('heart', size: 40, color: C.mute),
              const SizedBox(height: 12),
              Text(app.t('explore.savedEmptyH'), style: tt.titleMedium),
              const SizedBox(height: 4),
              Text(app.t('explore.savedSub'), style: tt.bodyMedium, textAlign: TextAlign.center),
            ]),
          )
        else
          for (final o in items) Padding(padding: const EdgeInsets.only(bottom: 24), child: OfferCard(o)),
      ]),
    );
  }
}

class TripsScreen extends StatefulWidget {
  const TripsScreen({super.key});
  @override
  State<TripsScreen> createState() => _TripsState();
}

class _TripsState extends State<TripsScreen> {
  Future<List<Map>>? rows;
  String? forUser;

  @override
  Widget build(BuildContext context) => ListenableBuilder(listenable: app, builder: (context, _) => _body(context));

  Widget _body(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final u = app.user;
    if (u?.id != forUser) {
      forUser = u?.id;
      rows = u == null ? null : app.myBookings();
    }
    return SafeArea(
      bottom: false,
      child: ListView(padding: const EdgeInsets.fromLTRB(20, 20, 20, 112), children: [
        Text(app.t('trips.title'), style: tt.headlineMedium),
        const SizedBox(height: 16),
        if (u == null) ...[
          Text(app.t('auth.loginSub'), style: tt.bodyMedium),
          const SizedBox(height: 16),
          FilledButton(onPressed: () => showAuth(context), child: Text(app.t('nav.login'))),
        ] else
          FutureBuilder<List<Map>>(
            future: rows,
            builder: (_, snap) {
              if (snap.connectionState != ConnectionState.done) return const Padding(padding: EdgeInsets.only(top: 40), child: Center(child: CircularProgressIndicator(color: C.lake)));
              final list = snap.data ?? const <Map>[];
              if (list.isEmpty) return Padding(padding: const EdgeInsets.only(top: 8), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(app.t('trips.emptyH'), style: tt.titleMedium), const SizedBox(height: 4), Text(app.t('trips.emptyP'), style: tt.bodyMedium)]));
              return Column(children: [for (final b in list) _Trip(b, () => setState(() => rows = app.myBookings()))]);
            },
          ),
      ]),
    );
  }
}

class _Trip extends StatelessWidget {
  const _Trip(this.b, this.onPaid);
  final Map b;
  final VoidCallback onPaid;
  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final matches = app.offers.where((o) => o.id == b['listing_id']);
    final o = matches.isEmpty ? null : matches.first;
    final d = DateTime.tryParse('${b['date']}');
    final confirmed = b['status'] == 'confirmed';
    final paid = b['pay'] == 'paid';
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(border: Border.all(color: C.line), borderRadius: BorderRadius.circular(16)),
      child: Row(children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(o == null ? '${b['code'] ?? ''}' : tr(o.title, app.lang), style: tt.titleMedium, maxLines: 2, overflow: TextOverflow.ellipsis),
            const SizedBox(height: 4),
            Text('${d == null ? b['date'] : app.date(d)} \u00b7 ${b['code'] ?? ''}', style: tt.bodyMedium),
          ]),
        ),
        const SizedBox(width: 12),
        Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
          Text(app.money((b['total'] as num?) ?? 0), style: tt.titleMedium?.copyWith(fontWeight: FontWeight.w600)),
          if (confirmed) ...[
            const SizedBox(height: 4),
            Text(paid ? ps('paid') : ps('await'), style: tt.labelSmall?.copyWith(color: paid ? C.lake : const Color(0xFF8A5A00), fontWeight: FontWeight.w600)),
          ],
          if (confirmed && !paid) ...[
            const SizedBox(height: 8),
            FilledButton(
              style: FilledButton.styleFrom(minimumSize: const Size(0, 36), padding: const EdgeInsets.symmetric(horizontal: 16)),
              onPressed: () async {
                final ok = await showPay(context, b, o == null ? '${b['code'] ?? ''}' : tr(o.title, app.lang));
                if (ok == true) onPaid();
              },
              child: Text(ps('pay')),
            ),
          ],
        ]),
      ]),
    );
  }
}
