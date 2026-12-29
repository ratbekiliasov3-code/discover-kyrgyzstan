import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'app.dart';
import 'config.dart';
import 'screens/shell.dart';
import 'theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Supabase.initialize(url: supabaseUrl, publishableKey: supabaseKey);
  runApp(const DiscoverApp());
  app.load();
}

class DiscoverApp extends StatelessWidget {
  const DiscoverApp({super.key});
  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: app,
        builder: (_, _) => MaterialApp(
          title: 'Discover Kyrgyzstan',
          debugShowCheckedModeBanner: false,
          theme: buildTheme(),
          builder: (_, child) => ColoredBox(color: C.surface, child: Center(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 560), child: child))),
          home: app.ready ? const Shell() : const Scaffold(body: SizedBox.shrink()),
        ),
      );
}
