import 'package:flutter/material.dart';
import '../app.dart';
import '../icons.dart';
import '../theme.dart';
import 'catalog.dart';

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
    Widget item(int i, String icon, String label) {
      final on = tab == i;
      return Expanded(
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () => setState(() => tab = i),
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            LineIcon(icon, size: 24, color: on ? C.lake : C.mute),
            const SizedBox(height: 4),
            Text(label, style: tt.labelSmall?.copyWith(color: on ? C.lake : C.mute, fontWeight: on ? FontWeight.w600 : FontWeight.w500)),
          ]),
        ),
      );
    }

    return Scaffold(
      body: IndexedStack(index: tab, children: const [CatalogScreen(), SavedScreen()]),
      bottomNavigationBar: DecoratedBox(
        decoration: const BoxDecoration(color: C.bg, border: Border(top: BorderSide(color: C.line))),
        child: SafeArea(
          top: false,
          child: SizedBox(
            height: 64,
            child: Row(children: [
              item(0, 'all', app.t('nav.explore')),
              item(1, 'heart', app.t('nav.saved')),
            ]),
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
      child: ListView(padding: const EdgeInsets.only(bottom: 32), children: [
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
