import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

/// Text in one of the three languages. A missing one falls back to Russian, then English.
String tr(Map? m, String lang) => (m?[lang] ?? m?['ru'] ?? m?['en'] ?? '').toString();
List<String> trList(Map? m, String lang) => List<String>.from((m?[lang] ?? m?['ru'] ?? m?['en'] ?? const []) as List);

class Extra {
  Extra(this.id, this.name, this.price);
  final String id;
  final Map name;
  final num price;
}

class Offer {
  Offer({
    required this.id, required this.cat, required this.region, this.regionName, required this.price, required this.unit, this.days,
    required this.host, required this.lang, required this.season, this.kind, this.deposit, this.cancel, this.difficulty, this.roomType,
    this.groupMin, this.groupMax, this.kid, required this.title, required this.place, required this.desc, required this.inc,
    this.itin, this.exc, this.extras = const [], this.seasonPrice = const [], required this.photos, required this.verified,
    required this.partner, this.packageOffer = false,
  });
  final String id, cat, region, unit, host, lang;
  final String? regionName, kind, cancel, difficulty, roomType;
  final num price;
  final int? days, groupMin, groupMax, kid;
  final num? deposit;
  final List<int> season;
  final Map title, place, desc, inc;
  final Map? itin, exc;
  final List<Extra> extras;
  final List<({List<int> months, num price})> seasonPrice;
  final List<String> photos;
  final bool verified, partner, packageOffer;

  num priceOn(DateTime? d) {
    if (d == null) return price;
    for (final s in seasonPrice) {
      if (s.months.contains(d.month - 1)) return s.price;
    }
    return price;
  }

  num get lowest => seasonPrice.fold<num>(price, (m, s) => s.price < m ? s.price : m);

  factory Offer.sample(Map j) {
    final sp = (j['seasonPrice'] as List? ?? []).map((s) => (months: List<int>.from(s['months']), price: s['price'] as num)).toList();
    final v = (j['photos'] as List? ?? []).cast<String>();
    return Offer(
      id: j['id'], cat: j['cat'], region: j['region'], price: j['price'], unit: j['unit'], days: j['days'], host: j['host'], lang: j['lang'],
      season: List<int>.from(j['season']), kind: j['kind'], deposit: j['deposit'], cancel: j['cancel'], difficulty: j['difficulty'], roomType: j['roomType'],
      groupMin: j['group']?[0], groupMax: j['group']?[1], kid: j['kid'], title: j['title'], place: j['place'], desc: j['desc'], inc: j['inc'],
      itin: j['itin'], exc: j['exc'],
      extras: (j['extras'] as List).map((x) => Extra(x['id'], x['name'], x['price'])).toList(),
      seasonPrice: sp, photos: v, verified: (j['v'] as List).length >= 2, partner: false, packageOffer: j['format'] == 'package',
    );
  }

  /// A partner offer as the website stores it (the `data` column of the listings table).
  factory Offer.partner(Map row) {
    final d = Map<String, dynamic>.from(row['data'] as Map);
    List<String> lines(String? s) => (s ?? '').split('\n').map((x) => x.trim()).where((x) => x.isNotEmpty).toList();
    final titleEn = (d['titleEn'] ?? '').toString(), titleRu = (d['titleRu'] ?? '').toString();
    final descEn = (d['descEn'] ?? '').toString(), descRu = (d['descRu'] ?? '').toString();
    final kyTitle = d['tr']?['ky']?['title'], kyDesc = d['tr']?['ky']?['desc'];
    Map three(String en, String ru, [String? ky]) => {'en': en.isEmpty ? ru : en, 'ru': ru.isEmpty ? en : ru, 'ky': (ky ?? '').isNotEmpty ? ky : (ru.isEmpty ? en : ru)};
    final place = (d['place'] ?? '').toString();
    final extras = <Extra>[];
    final xs = lines(d['extras']?.toString());
    for (var i = 0; i < xs.length; i++) {
      final p = xs[i].split('=').map((e) => e.trim()).toList();
      final n = p.length > 1 ? num.tryParse(p[1]) : null;
      if (p[0].isNotEmpty && n != null && n > 0) extras.add(Extra('x$i', {'en': p[0], 'ru': p[0], 'ky': p[0]}, n));
    }
    final sp = <({List<int> months, num price})>[];
    for (final line in lines(d['seasonal']?.toString())) {
      final p = line.split('=').map((e) => e.trim()).toList();
      final n = p.length > 1 ? num.tryParse(p[1]) : null;
      final ms = p[0].split(RegExp(r'[,\s]+')).map((e) => (int.tryParse(e) ?? 0) - 1).where((m) => m >= 0 && m < 12).toList();
      if (ms.isNotEmpty && n != null && n > 0) sp.add((months: ms, price: n));
    }
    final photos = ((d['photos'] as List?) ?? []).whereType<String>().where((p) => p.startsWith('http') || p.startsWith('data:image')).toList();
    final inc = lines(d['includes']?.toString());
    final itin = lines(d['itinerary']?.toString());
    final exc = lines(d['excludes']?.toString());
    final isPack = d['format'] == 'package';
    return Offer(
      id: row['id'], cat: d['cat'] ?? 'tour', region: d['region'] ?? 'other', regionName: d['regionName'], price: d['price'] ?? 0, unit: d['unit'] ?? 'per_person',
      host: (row['host'] ?? '—').toString(), lang: ((d['languages'] as List?) ?? []).join(', '), season: List<int>.from(d['season'] ?? const [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
      kind: d['kind'], deposit: d['deposit'], cancel: d['cancel'], difficulty: d['difficulty'], roomType: d['roomType'],
      groupMin: d['groupMin'] ?? 1, groupMax: d['capacity'], kid: d['kid'],
      title: three(titleEn, titleRu, kyTitle), place: {'en': place, 'ru': place, 'ky': place}, desc: three(descEn, descRu, kyDesc),
      inc: {'en': inc, 'ru': inc, 'ky': inc}, itin: (d['cat'] == 'tour' || isPack) && itin.isNotEmpty ? {'en': itin, 'ru': itin, 'ky': itin} : null,
      exc: exc.isNotEmpty ? {'en': exc, 'ru': exc, 'ky': exc} : null, extras: extras, seasonPrice: sp, photos: photos, verified: true, partner: true, packageOffer: isPack,
    );
  }
}

/// Everything the screens share: the language, the offers and who is signed in.
class AppState extends ChangeNotifier {
  String lang = 'ru';
  List<Offer> offers = [];
  Map<String, Map> dicts = {};
  bool ready = false;
  bool liveFailed = false;
  final Set<String> saved = {};

  bool isSaved(String id) => saved.contains(id);
  void toggleSaved(String id) {
    if (!saved.remove(id)) saved.add(id);
    notifyListeners();
  }

  /// The signed-in traveller's own bookings (the database lets everyone read only their own).
  Future<List<Map>> myBookings() async {
    final rows = await sb.from('bookings').select('code,listing_id,date,days,travellers,total,status,pay,created_at').order('created_at', ascending: false);
    return List<Map>.from(rows as List);
  }

  SupabaseClient get sb => Supabase.instance.client;
  User? get user => sb.auth.currentUser;

  Future<void> load() async {
    for (final l in ['ru', 'en', 'ky']) {
      dicts[l] = jsonDecode(await rootBundle.loadString('assets/data/$l.json')) as Map;
    }
    final samples = (jsonDecode(await rootBundle.loadString('assets/data/listings.json')) as List).map((j) => Offer.sample(j as Map)).toList();
    offers = samples;
    ready = true;
    notifyListeners();
    sb.auth.onAuthStateChange.listen((_) => notifyListeners());
    await loadLive();
  }

  /// Offers published by partners. A failed request leaves the sample offers in place.
  Future<void> loadLive() async {
    try {
      final rows = await sb.from('listings').select('id,status,host,data,created_at').eq('status', 'live').order('created_at', ascending: false);
      final live = rows.map<Offer>((r) => Offer.partner(r)).toList();
      offers = [...live, ...offers.where((o) => !o.partner)];
      liveFailed = false;
    } catch (_) {
      liveFailed = true;
    }
    notifyListeners();
  }

  void setLang(String l) {
    lang = l;
    notifyListeners();
  }

  /// Text by a dotted path in the website's dictionary, e.g. t('listing.reserve'). {n} style placeholders are filled from vars.
  String t(String path, [Map<String, Object>? vars]) {
    dynamic v = dicts[lang] ?? dicts['ru'];
    for (final k in path.split('.')) {
      v = v is Map ? v[k] : null;
    }
    var s = v is String ? v : path;
    vars?.forEach((k, val) => s = s.replaceAll('{$k}', '$val'));
    return s;
  }

  List<String> list(String path) {
    dynamic v = dicts[lang];
    for (final k in path.split('.')) {
      v = v is Map ? v[k] : null;
    }
    return v is List ? List<String>.from(v) : <String>[];
  }

  String plural(int n, String key) {
    final f = list('pl.$key');
    if (f.isEmpty) return '';
    if (lang == 'ru') {
      final a = n.abs() % 100, b = a % 10;
      if (a > 10 && a < 20) return f[2];
      if (b > 1 && b < 5) return f[1];
      if (b == 1) return f[0];
      return f[2];
    }
    if (lang == 'ky') return f[0];
    return n == 1 ? f[0] : f[1];
  }

  String money(num v) => '\$${v.round().toString().replaceAllMapped(RegExp(r'(\d)(?=(\d{3})+$)'), (m) => '${m[1]}\u00a0')}';

  String date(DateTime d) => '${d.day} ${list('months')[d.month - 1]} ${d.year}';

  String regionLabel(Offer o) => o.region == 'other' && (o.regionName ?? '').isNotEmpty ? o.regionName! : t('regionShort.${o.region}');
}

final app = AppState();
