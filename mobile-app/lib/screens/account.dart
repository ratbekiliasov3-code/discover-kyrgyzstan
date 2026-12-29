import 'package:flutter/material.dart';
import '../app.dart';
import '../icons.dart';
import '../theme.dart';
import 'auth.dart';

String profileLabel() => const {'ru': 'Профиль', 'en': 'Profile', 'ky': 'Профиль'}[app.lang] ?? 'Profile';

/// Who is signed in, and the way out. For a guest: the way in.
class AccountScreen extends StatelessWidget {
  const AccountScreen({super.key});
  @override
  Widget build(BuildContext context) => ListenableBuilder(listenable: app, builder: (context, _) => _body(context));

  Widget _body(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final u = app.user;
    final name = (u?.userMetadata?['name'] ?? '').toString().trim();
    return SafeArea(
      bottom: false,
      child: ListView(padding: const EdgeInsets.fromLTRB(20, 20, 20, 112), children: [
        Row(children: [
          Expanded(child: Text(profileLabel(), style: tt.headlineMedium)),
          PopupMenuButton<String>(
            onSelected: app.setLang,
            color: C.bg,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            itemBuilder: (_) => const [
              PopupMenuItem(value: 'ru', child: Text('Русский')),
              PopupMenuItem(value: 'en', child: Text('English')),
              PopupMenuItem(value: 'ky', child: Text('Кыргызча')),
            ],
            child: Padding(
              padding: const EdgeInsets.all(8),
              child: Row(children: [
                Text(app.lang.toUpperCase(), style: tt.labelLarge?.copyWith(fontSize: 14)),
                const LineIcon('chevron', size: 16, color: C.mute),
              ]),
            ),
          ),
        ]),
        const SizedBox(height: 24),
        if (u == null) ...[
          const Center(child: LineIcon('user', size: 44, color: C.mute)),
          const SizedBox(height: 16),
          Text(app.t('auth.loginSub'), style: tt.bodyMedium, textAlign: TextAlign.center),
          const SizedBox(height: 20),
          FilledButton(onPressed: () => showAuth(context), child: Text(app.t('nav.login'))),
        ] else ...[
          Row(children: [
            CircleAvatar(radius: 28, backgroundColor: C.lake, child: Text((name.isNotEmpty ? name : (u.email ?? '?')).characters.first.toUpperCase(), style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w600))),
            const SizedBox(width: 16),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                if (name.isNotEmpty) Text(name, style: tt.titleMedium),
                Text(u.email ?? '', style: tt.bodyMedium, overflow: TextOverflow.ellipsis),
              ]),
            ),
          ]),
          const SizedBox(height: 28),
          OutlinedButton(
            onPressed: () => app.sb.auth.signOut(),
            style: OutlinedButton.styleFrom(foregroundColor: C.red),
            child: Text(app.t('nav.logout')),
          ),
        ],
      ]),
    );
  }
}
