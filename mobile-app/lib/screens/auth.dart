import 'dart:ui' show ImageFilter;
import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart' show AuthException;
import '../app.dart';
import '../icons.dart';
import '../theme.dart';

/// Opens the sign-in sheet. True when the person ends up signed in.
Future<bool> showAuth(BuildContext context) async {
  final ok = await showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    backgroundColor: C.bg,
    showDragHandle: true,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
    builder: (_) => const _AuthSheet(),
  );
  if (ok == true && context.mounted) {
    final u = app.user;
    final name = (u?.userMetadata?['name'] ?? '').toString().trim();
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      backgroundColor: C.ink,
      behavior: SnackBarBehavior.floating,
      duration: const Duration(seconds: 3),
      content: Row(children: [
        const Icon(Icons.check_circle, color: Colors.white, size: 20),
        const SizedBox(width: 10),
        Expanded(child: Text(name.isNotEmpty ? '$name \u00b7 ${u?.email ?? ''}' : (u?.email ?? ''), style: const TextStyle(color: Colors.white), maxLines: 1, overflow: TextOverflow.ellipsis)),
      ]),
    ));
  }
  return ok ?? false;
}

class AccountButton extends StatelessWidget {
  const AccountButton({super.key});
  @override
  Widget build(BuildContext context) => ListenableBuilder(listenable: app, builder: (context, _) => _button(context));

  Widget _button(BuildContext context) {
    final u = app.user;
    final tt = Theme.of(context).textTheme;
    if (u == null) {
      return IconButton(onPressed: () => showAuth(context), icon: const LineIcon('user', size: 22), tooltip: app.t('nav.login'));
    }
    final name = (u.userMetadata?['name'] ?? '').toString().trim();
    final who = name.isNotEmpty ? name : (u.email ?? '?');
    final initial = who.characters.first.toUpperCase();
    return PopupMenuButton<String>(
      color: Colors.transparent,
      elevation: 0,
      shadowColor: Colors.transparent,
      surfaceTintColor: Colors.transparent,
      padding: EdgeInsets.zero,
      offset: const Offset(0, 48),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      onSelected: (_) => app.sb.auth.signOut(),
      itemBuilder: (_) => [
        PopupMenuItem<String>(
          value: 'out',
          padding: EdgeInsets.zero,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(18),
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
              child: Container(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: .72),
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: Colors.white.withValues(alpha: .6)),
                  boxShadow: const [BoxShadow(color: Color(0x1F0E1A18), blurRadius: 24, offset: Offset(0, 8))],
                ),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                  if (name.isNotEmpty) Text(name, style: tt.titleSmall),
                  Text(u.email ?? '', style: tt.bodyMedium),
                  const SizedBox(height: 10),
                  const Divider(height: 1, color: Color(0x240E1A18)),
                  const SizedBox(height: 10),
                  Text(app.t('nav.logout'), style: tt.titleSmall?.copyWith(color: C.red)),
                ]),
              ),
            ),
          ),
        ),
      ],
      child: Padding(
        padding: const EdgeInsets.all(6),
        child: CircleAvatar(radius: 18, backgroundColor: C.lake, child: Text(initial, style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w600))),
      ),
    );
  }
}

class _AuthSheet extends StatefulWidget {
  const _AuthSheet();
  @override
  State<_AuthSheet> createState() => _AuthSheetState();
}

class _AuthSheetState extends State<_AuthSheet> {
  bool register = false, busy = false, agree = false, sent = false, tried = false, showPw = false;
  final name = TextEditingController(), email = TextEditingController(), password = TextEditingController();
  String msg = '';

  static final _mail = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$');
  String? err(String k) {
    if (!tried) return null;
    if (k == 'email' && !_mail.hasMatch(email.text.trim())) return app.t('auth.errEmail');
    if (k == 'password' && password.text.length < 8) return app.t('auth.errPassword');
    if (k == 'name' && register && name.text.trim().isEmpty) return app.t('auth.errName');
    if (k == 'agree' && register && !agree) return app.t('auth.errAgree');
    return null;
  }

  Future<void> submit() async {
    setState(() { tried = true; msg = ''; });
    if (['email', 'password', 'name', 'agree'].any((k) => err(k) != null)) return;
    setState(() => busy = true);
    try {
      if (register) {
        final r = await app.sb.auth.signUp(email: email.text.trim(), password: password.text, data: {'name': name.text.trim(), 'role': 'traveller'});
        if (r.session == null) { setState(() => sent = true); return; }
      } else {
        await app.sb.auth.signInWithPassword(email: email.text.trim(), password: password.text);
      }
      if (mounted) Navigator.pop(context, true);
    } on AuthException catch (e) {
      final m = e.message.toLowerCase();
      setState(() => msg = m.contains('already') ? app.t('auth.errExists') : m.contains('confirm') ? app.t('auth.errConfirm') : app.t('auth.errAuth'));
    } catch (_) {
      setState(() => msg = app.t('extra.saveFail'));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Widget field(String label, TextEditingController c, String key, {bool pw = false, TextInputType? type}) => Padding(
        padding: const EdgeInsets.only(bottom: 16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(label, style: Theme.of(context).textTheme.labelLarge?.copyWith(fontSize: 14)),
          const SizedBox(height: 6),
          TextField(
            controller: c,
            obscureText: pw && !showPw,
            keyboardType: type,
            autocorrect: false,
            onChanged: (_) { if (tried) setState(() {}); },
            decoration: InputDecoration(
              suffixIcon: pw ? TextButton(onPressed: () => setState(() => showPw = !showPw), child: Text(showPw ? app.t('auth.hide') : app.t('auth.show'), style: const TextStyle(color: C.mute))) : null,
            ),
          ),
          if (err(key) != null) Padding(padding: const EdgeInsets.only(top: 4), child: Text(err(key)!, style: const TextStyle(color: C.red, fontSize: 13))),
        ]),
      );

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 0, 20, 20 + MediaQuery.of(context).viewInsets.bottom + MediaQuery.of(context).viewPadding.bottom),
      child: SingleChildScrollView(
        child: sent
            ? Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(app.t('auth.sentH'), style: tt.titleLarge),
                const SizedBox(height: 8),
                Text(app.t('auth.sentP', {'email': email.text.trim()}), style: tt.bodyMedium),
                const SizedBox(height: 20),
                FilledButton(onPressed: () => Navigator.pop(context, false), child: Text(app.t('modal.close'))),
              ])
            : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(app.t(register ? 'auth.registerH' : 'auth.loginH'), style: tt.titleLarge),
                const SizedBox(height: 4),
                Text(app.t(register ? 'auth.registerSub' : 'auth.loginSub'), style: tt.bodyMedium),
                const SizedBox(height: 20),
                if (register) field(app.t('auth.name'), name, 'name'),
                field(app.t('auth.email'), email, 'email', type: TextInputType.emailAddress),
                field(app.t('auth.password'), password, 'password', pw: true),
                if (register)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 16),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      InkWell(
                        onTap: () => setState(() => agree = !agree),
                        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Checkbox(value: agree, activeColor: C.lake, onChanged: (v) => setState(() => agree = v ?? false)),
                          Expanded(child: Padding(padding: const EdgeInsets.only(top: 12), child: Text(app.t('auth.agree'), style: tt.bodyMedium))),
                        ]),
                      ),
                      if (err('agree') != null) Text(err('agree')!, style: const TextStyle(color: C.red, fontSize: 13)),
                    ]),
                  ),
                if (msg.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 12), child: Text(msg, style: const TextStyle(color: C.red))),
                FilledButton(onPressed: busy ? null : submit, child: busy ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : Text(app.t(register ? 'auth.submitRegister' : 'auth.submitLogin'))),
                const SizedBox(height: 8),
                Center(
                  child: TextButton(
                    onPressed: () => setState(() { register = !register; msg = ''; tried = false; }),
                    child: Text('${app.t(register ? 'auth.haveAccount' : 'auth.noAccount')} ${app.t(register ? 'nav.login' : 'nav.register')}', style: const TextStyle(color: C.lake)),
                  ),
                ),
              ]),
      ),
    );
  }
}
