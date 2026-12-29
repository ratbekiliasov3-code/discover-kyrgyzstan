import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../app.dart';
import '../theme.dart';
import '../widgets.dart';

const _s = {
  'ru': {'pay': 'Оплатить', 'title': 'Оплата картой', 'demo': 'Демо-оплата: деньги не списываются. Попробуйте 4242 4242 4242 4242', 'number': 'Номер карты', 'expiry': 'Срок (ММ/ГГ)', 'cvc': 'CVC', 'holder': 'Имя на карте', 'bad': 'Проверьте данные карты', 'declined': 'Карта отклонена. Попробуйте другую карту', 'done': 'Оплачено', 'doneP': 'Демо-оплата прошла', 'test': 'Вставить тестовую карту', 'paid': 'Оплачено', 'await': 'Ожидает оплаты', 'confirmed': 'Подтверждено', 'sent': 'Отправлено', 'declinedB': 'Отклонено', 'cancelled': 'Отменено'},
  'en': {'pay': 'Pay', 'title': 'Pay by card', 'demo': 'Demo payment: no money is charged. Try 4242 4242 4242 4242', 'number': 'Card number', 'expiry': 'Valid until (MM/YY)', 'cvc': 'CVC', 'holder': 'Name on card', 'bad': 'Check the card details', 'declined': 'The card was declined. Try another card', 'done': 'Paid', 'doneP': 'Demo payment went through', 'test': 'Fill test card', 'paid': 'Paid', 'await': 'Awaiting payment', 'confirmed': 'Confirmed', 'sent': 'Sent', 'declinedB': 'Declined', 'cancelled': 'Cancelled'},
  'ky': {'pay': 'Төлөө', 'title': 'Карта менен төлөө', 'demo': 'Демо төлөм: акча алынбайт. 4242 4242 4242 4242 сынап көрүңүз', 'number': 'Карта номери', 'expiry': 'Мөөнөтү (АА/ЖЖ)', 'cvc': 'CVC', 'holder': 'Картадагы аты', 'bad': 'Карта маалыматын текшериңиз', 'declined': 'Карта четке кагылды. Башка карта аракет кылыңыз', 'done': 'Төлөндү', 'doneP': 'Демо төлөм өттү', 'test': 'Сыноо картасын толтуруу', 'paid': 'Төлөндү', 'await': 'Төлөм күтүлүүдө', 'confirmed': 'Ырасталды', 'sent': 'Жөнөтүлдү', 'declinedB': 'Четке кагылды', 'cancelled': 'Жокко чыгарылды'},
};
String ps(String k) => (_s[app.lang] ?? _s['en']!)[k] ?? k;

bool _luhn(String n) {
  var s = 0;
  for (var i = 0; i < n.length; i++) {
    var d = int.parse(n[n.length - 1 - i]);
    if (i.isOdd) { d *= 2; if (d > 9) d -= 9; }
    s += d;
  }
  return s % 10 == 0;
}

/// 'ok', 'bad' (typo) or 'declined' (4000 0000 0000 0002).
String checkCard(String number, String expiry, String cvc, String holder) {
  final n = number.replaceAll(' ', '');
  final m = RegExp(r'^(\d\d)\s*/\s*(\d\d)$').firstMatch(expiry.trim());
  if (!RegExp(r'^\d{13,19}$').hasMatch(n) || !_luhn(n) || m == null || !RegExp(r'^\d{3,4}$').hasMatch(cvc) || holder.trim().length < 2) return 'bad';
  final mo = int.parse(m.group(1)!), yr = 2000 + int.parse(m.group(2)!);
  final now = DateTime.now();
  if (mo < 1 || mo > 12 || yr < now.year || (yr == now.year && mo < now.month)) return 'bad';
  return n == '4000000000000002' ? 'declined' : 'ok';
}

class _Fmt extends TextInputFormatter {
  _Fmt(this.expiry);
  final bool expiry;
  @override
  TextEditingValue formatEditUpdate(TextEditingValue o, TextEditingValue n) {
    final d = n.text.replaceAll(RegExp(r'\D'), '');
    String out;
    if (expiry) {
      final x = d.length > 4 ? d.substring(0, 4) : d;
      out = x.length > 2 ? '${x.substring(0, 2)} / ${x.substring(2)}' : x;
    } else {
      final x = d.length > 19 ? d.substring(0, 19) : d;
      out = [for (var i = 0; i < x.length; i += 4) x.substring(i, i + 4 > x.length ? x.length : i + 4)].join(' ');
    }
    return TextEditingValue(text: out, selection: TextSelection.collapsed(offset: out.length));
  }
}

/// Returns true when the booking was paid.
Future<bool?> showPay(BuildContext context, Map b, String title) => showGlassSheet<bool>(context, (_) => _PaySheet(b: b, title: title));

class _PaySheet extends StatefulWidget {
  const _PaySheet({required this.b, required this.title});
  final Map b;
  final String title;
  @override
  State<_PaySheet> createState() => _PayState();
}

class _PayState extends State<_PaySheet> {
  final number = TextEditingController(), expiry = TextEditingController(), cvc = TextEditingController(), holder = TextEditingController();
  String? err;
  bool busy = false, done = false;

  @override
  void initState() {
    super.initState();
    holder.text = '${app.user?.userMetadata?['name'] ?? ''}';
  }

  Future<void> submit() async {
    final r = checkCard(number.text, expiry.text, cvc.text, holder.text);
    if (r != 'ok') { setState(() => err = r); return; }
    setState(() { busy = true; err = null; });
    try {
      await app.sb.rpc('pay_booking_demo', params: {'p_code': widget.b['code'], 'p_last4': number.text.replaceAll(' ', '').substring(number.text.replaceAll(' ', '').length - 4)});
      if (mounted) setState(() { done = true; busy = false; });
    } catch (_) {
      if (mounted) setState(() { err = 'declined'; busy = false; });
    }
  }

  Widget field(TextEditingController c, String label, {String? hint, TextInputFormatter? fmt, bool digits = true, int? max}) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: TextField(
          controller: c,
          keyboardType: digits ? TextInputType.number : TextInputType.name,
          inputFormatters: [if (fmt != null) fmt, if (max != null) LengthLimitingTextInputFormatter(max)],
          onChanged: (_) { if (err != null) setState(() => err = null); },
          decoration: InputDecoration(labelText: label, hintText: hint),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final pad = MediaQuery.of(context).viewInsets.bottom;
    if (done) {
      return Padding(
        padding: EdgeInsets.fromLTRB(24, 28, 24, 28 + pad),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Icon(Icons.check_circle, color: C.lake, size: 44),
          const SizedBox(height: 12),
          Text(ps('done'), style: tt.headlineSmall),
          const SizedBox(height: 4),
          Text(ps('doneP'), style: tt.bodyMedium),
          const SizedBox(height: 20),
          SizedBox(width: double.infinity, child: FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('OK'))),
        ]),
      );
    }
    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(24, 8, 24, 24 + pad),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(ps('title'), style: tt.headlineSmall),
        const SizedBox(height: 4),
        Text('${widget.title} \u00b7 ${app.money((widget.b['total'] as num?) ?? 0)}', style: tt.bodyMedium),
        const SizedBox(height: 12),
        Container(padding: const EdgeInsets.all(12), decoration: BoxDecoration(color: const Color(0xFFFFF3D6), borderRadius: BorderRadius.circular(12)), child: Text(ps('demo'), style: tt.bodySmall)),
        const SizedBox(height: 16),
        field(number, ps('number'), hint: '4242 4242 4242 4242', fmt: _Fmt(false)),
        Row(children: [
          Expanded(child: field(expiry, ps('expiry'), hint: 'MM / YY', fmt: _Fmt(true))),
          const SizedBox(width: 12),
          Expanded(child: field(cvc, ps('cvc'), hint: '123', max: 4)),
        ]),
        field(holder, ps('holder'), digits: false),
        if (err != null) Padding(padding: const EdgeInsets.only(bottom: 12), child: Text(ps(err == 'bad' ? 'bad' : 'declined'), style: tt.bodyMedium?.copyWith(color: C.red))),
        SizedBox(width: double.infinity, child: FilledButton(onPressed: busy ? null : submit, child: Text('${ps('pay')} ${app.money((widget.b['total'] as num?) ?? 0)}'))),
        Center(
          child: TextButton(
            onPressed: () => setState(() { number.text = '4242 4242 4242 4242'; expiry.text = '12 / 34'; cvc.text = '123'; if (holder.text.isEmpty) holder.text = 'Test Traveller'; err = null; }),
            child: Text(ps('test')),
          ),
        ),
      ]),
    );
  }
}
