import 'package:flutter/material.dart';
import '../app.dart';
import '../theme.dart';
import '../widgets.dart';
import 'auth.dart';

Future<void> showBooking(BuildContext context, Offer o) => showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: C.bg,
      showDragHandle: true,
      useSafeArea: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (_) => _Booking(o),
    );

DateTime _day(DateTime d) => DateTime(d.year, d.month, d.day);
String _iso(DateTime d) => '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

class _Booking extends StatefulWidget {
  const _Booking(this.o);
  final Offer o;
  @override
  State<_Booking> createState() => _BookingState();
}

class _BookingState extends State<_Booking> {
  Offer get o => widget.o;
  Set<String> closed = {};
  late DateTime date;
  late int n = o.unit == 'per_night' || o.unit == 'per_hour' ? 2 : 1;
  late int g = o.unit == 'per_person' ? 2 : 1;
  int kids = 0;
  final picked = <String>{};
  bool busy = false, fail = false;
  String? code;

  bool get multi => o.unit == 'per_night' || o.unit == 'per_day' || o.unit == 'per_hour';
  int get length => o.unit == 'per_hour' ? 1 : multi ? n : (o.days ?? 1);

  @override
  void initState() {
    super.initState();
    date = _first();
    _loadClosed();
  }

  /// First in-season date at least two weeks from today.
  DateTime _first() {
    var d = _day(DateTime.now()).add(const Duration(days: 14));
    for (var i = 0; i < 400 && (!o.season.contains(d.month - 1) || closed.contains(_iso(d))); i++) {
      d = d.add(const Duration(days: 1));
    }
    return d;
  }

  Future<void> _loadClosed() async {
    try {
      final rows = await app.sb.from('blocked_dates').select('day').eq('listing_id', o.id);
      closed = rows.map<String>((r) => r['day'].toString()).toSet();
      if (mounted) setState(() { if (closed.contains(_iso(date))) date = _first(); });
    } catch (_) {}
  }

  bool get taken => List.generate(length, (i) => _iso(date.add(Duration(days: i)))).any(closed.contains);
  int get people => g + kids;
  List<Extra> get chosen => o.extras.where((x) => picked.contains(x.id)).toList();

  ({num base, int qty, String label}) get calc {
    final price = o.priceOn(date);
    final kid = o.kid ?? 100;
    final kidPrice = (price * kid / 100).round();
    final m = app.money;
    if (o.unit == 'per_person') return (base: price * g + kidPrice * kids, qty: g, label: '${m(price)} × $g ${app.plural(g, 'traveller')}');
    if (o.unit == 'per_night') {
      final rooms = (g / 2).ceil();
      final qty = n * rooms;
      return (base: price * qty, qty: qty, label: '${m(price)} × $n ${app.plural(n, 'night')}${rooms > 1 ? ' × $rooms ${app.plural(rooms, 'room')}' : ''}');
    }
    if (o.cat == 'rent') return (base: price * n * g, qty: n * g, label: '${m(price)} × $n ${app.plural(n, 'day')}${g > 1 ? ' × $g' : ''}');
    if (o.unit == 'per_day') return (base: price * n, qty: n, label: '${m(price)} × $n ${app.plural(n, 'day')}');
    if (o.unit == 'per_hour') return (base: price * n, qty: n, label: '${m(price)} × $n ${app.t('offer.hours').toLowerCase()}');
    if (o.unit == 'per_group') return (base: price, qty: 1, label: '${m(price)} · ${app.t('units.per_group')}');
    final cars = (g / 3).ceil();
    return (base: price * cars, qty: cars, label: '${m(price)} × $cars ${app.plural(cars, 'car')}');
  }

  num get total => calc.base + chosen.fold<num>(0, (s, x) => s + x.price * people);
  bool get groupBad => o.groupMin != null && o.groupMax != null && o.groupMax! > 1 && (people < o.groupMin! || people > o.groupMax!);
  bool get offSeason => !o.season.contains(date.month - 1);

  Future<void> reserve() async {
    if (app.user == null && !await showAuth(context)) return;
    if (app.user == null) return;
    setState(() { busy = true; fail = false; });
    try {
      final r = await app.sb.from('bookings').insert({
        'listing_id': o.id, 'date': _iso(date), 'days': length, 'travellers': people, 'quantity': calc.qty, 'kids': kids > 0 ? kids : null,
        'opts': chosen.isEmpty ? null : chosen.map((x) => tr(x.name, app.lang)).toList(), 'total': total,
      }).select('code').single();
      if (mounted) setState(() => code = r['code'] as String);
    } catch (_) {
      if (mounted) setState(() => fail = true);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> pickDate() async {
    final now = _day(DateTime.now());
    final d = await showDatePicker(
      context: context,
      initialDate: date.isBefore(now) ? now : date,
      firstDate: now,
      lastDate: now.add(const Duration(days: 730)),
      selectableDayPredicate: (d) => !closed.contains(_iso(d)),
      builder: (c, child) => Theme(data: Theme.of(c).copyWith(colorScheme: Theme.of(c).colorScheme.copyWith(primary: C.lake)), child: child!),
    );
    if (d != null) setState(() => date = d);
  }

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final bottom = MediaQuery.of(context).viewPadding.bottom;
    if (code != null) return _Done(o: o, code: code!, date: date, people: people, total: total);

    Widget row(String label, Widget control) => Padding(
          padding: const EdgeInsets.symmetric(vertical: 8),
          child: Row(children: [Expanded(child: Text(label, style: tt.bodyLarge)), control]),
        );
    final lines = <(String, num)>[(calc.label, calc.base), for (final x in chosen) ('${tr(x.name, app.lang)} × $people', x.price * people)];
    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(20, 0, 20, 20 + bottom),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(tr(o.title, app.lang), style: tt.titleLarge, maxLines: 2, overflow: TextOverflow.ellipsis),
        const SizedBox(height: 16),
        row(app.t(o.cat == 'stay' ? 'listing.checkin' : 'listing.date'), OutlinedButton(
          onPressed: pickDate,
          style: OutlinedButton.styleFrom(minimumSize: const Size(0, 44), padding: const EdgeInsets.symmetric(horizontal: 16)),
          child: Text(app.date(date)),
        )),
        if (multi) row(app.t(o.unit == 'per_night' ? 'listing.nights' : o.unit == 'per_hour' ? 'offer.hours' : 'listing.days'), Stepper2(value: n, onChanged: (v) => setState(() => n = v))),
        row(app.t(o.cat == 'rent' ? 'extra.qty' : (o.kid != null && o.unit == 'per_person') ? 'offer.adults' : 'listing.travellers'), Stepper2(value: g, max: 12, onChanged: (v) => setState(() => g = v))),
        if (o.kid != null && o.unit == 'per_person') ...[
          row(app.t('offer.kids'), Stepper2(value: kids, min: 0, max: 8, onChanged: (v) => setState(() => kids = v))),
          Text(app.t('offer.kidNote', {'p': o.kid!}), style: tt.bodyMedium),
        ],
        if (o.extras.isNotEmpty) ...[
          const SizedBox(height: 12),
          Text(app.t('offer.extras'), style: tt.titleMedium),
          for (final x in o.extras)
            CheckboxListTile(
              value: picked.contains(x.id),
              onChanged: (v) => setState(() => v == true ? picked.add(x.id) : picked.remove(x.id)),
              activeColor: C.lake,
              contentPadding: EdgeInsets.zero,
              controlAffinity: ListTileControlAffinity.leading,
              title: Text('${tr(x.name, app.lang)} · ${app.money(x.price)} ${app.t('offer.extraPer')}', style: tt.bodyLarge?.copyWith(fontSize: 15)),
            ),
        ],
        const SizedBox(height: 8),
        if (groupBad) _note(app.t('offer.groupWarn', {'a': o.groupMin!, 'b': o.groupMax!}), true),
        if (offSeason) _note(app.t('listing.outside', {'m': app.list('months')[date.month - 1], 's': o.season.length == 12 ? app.t('common.allYear') : o.season.map((m) => app.list('months')[m]).join(', ')}), true),
        if (taken) _note(app.t('more.closedDay'), true),
        const Divider(height: 24),
        for (final l in lines)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 4),
            child: Row(children: [Expanded(child: Text(l.$1, style: tt.bodyMedium)), Text(app.money(l.$2), style: tt.bodyLarge)]),
          ),
        Padding(
          padding: const EdgeInsets.symmetric(vertical: 4),
          child: Row(children: [Expanded(child: Text(app.t('listing.bookingFee'), style: tt.bodyMedium)), Text(app.money(0), style: tt.bodyLarge)]),
        ),
        const SizedBox(height: 8),
        Row(children: [Expanded(child: Text(app.t('common.total'), style: tt.titleMedium)), Text(app.money(total), style: tt.titleLarge)]),
        const SizedBox(height: 20),
        if (fail) Padding(padding: const EdgeInsets.only(bottom: 12), child: Text(app.t('extra.saveFail'), style: const TextStyle(color: C.red))),
        FilledButton(
          onPressed: busy || taken || groupBad ? null : reserve,
          child: busy ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : Text(app.t('listing.reserve')),
        ),
        const SizedBox(height: 12),
        Text(app.t('listing.fine'), style: tt.bodyMedium?.copyWith(fontSize: 13)),
      ]),
    );
  }

  Widget _note(String s, bool warn) => Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Text(s, style: TextStyle(color: warn ? C.red : C.mute, fontSize: 14, height: 1.4)),
      );
}

class _Done extends StatelessWidget {
  const _Done({required this.o, required this.code, required this.date, required this.people, required this.total});
  final Offer o;
  final String code;
  final DateTime date;
  final int people;
  final num total;

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final steps = [app.t('trips.sent'), app.t('extra.confirmed'), app.t('cart.paid')];
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 0, 20, 20 + MediaQuery.of(context).viewPadding.bottom),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(app.t('modal.sent'), style: tt.titleLarge),
        const SizedBox(height: 4),
        Text(tr(o.title, app.lang), style: tt.bodyMedium),
        const SizedBox(height: 20),
        // the route line: where this booking is now and what comes next
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          for (var i = 0; i < 3; i++) ...[
            Expanded(
              child: Column(children: [
                Row(children: [
                  Expanded(child: i == 0 ? const SizedBox() : Container(height: 1.5, color: C.line)),
                  Container(
                    width: 14, height: 14,
                    decoration: BoxDecoration(shape: BoxShape.circle, color: i == 0 ? C.lake : C.bg, border: Border.all(color: i == 0 ? C.lake : C.line, width: 1.5)),
                  ),
                  Expanded(child: i == 2 ? const SizedBox() : Container(height: 1.5, color: C.line)),
                ]),
                const SizedBox(height: 8),
                Text(steps[i], textAlign: TextAlign.center, style: tt.labelSmall?.copyWith(color: i == 0 ? C.ink : C.mute)),
              ]),
            ),
          ],
        ]),
        const SizedBox(height: 24),
        Row(children: [Expanded(child: Text(app.t('modal.date'), style: tt.bodyMedium)), Text(app.date(date), style: tt.bodyLarge)]),
        const SizedBox(height: 8),
        Row(children: [Expanded(child: Text(app.t('modal.travellers'), style: tt.bodyMedium)), Text('$people', style: tt.bodyLarge)]),
        const SizedBox(height: 8),
        Row(children: [Expanded(child: Text(app.t('common.total'), style: tt.bodyMedium)), Text(app.money(total), style: tt.titleMedium)]),
        const SizedBox(height: 20),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: C.surface, borderRadius: BorderRadius.circular(12)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(app.t('modal.code'), style: tt.bodyMedium),
            const SizedBox(height: 4),
            Text(code, style: tt.titleLarge?.copyWith(letterSpacing: 1, fontFeatures: const [FontFeature.tabularFigures()])),
          ]),
        ),
        const SizedBox(height: 16),
        Text(app.t('modal.confirm'), style: tt.bodyMedium),
        const SizedBox(height: 20),
        FilledButton(onPressed: () => Navigator.pop(context), child: Text(app.t('modal.done'))),
      ]),
    );
  }
}
