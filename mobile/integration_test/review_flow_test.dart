// Parcours filmé pour App Review (Apple, guideline 2.1) : lancé sur le simulateur
// iOS par .github/workflows/ios-review-video.yml, contre une API de test avec des
// annonces d'exemple (OTP_MOCK). Pas un test de non-régression : il avance
// lentement pour que la vidéo soit lisible.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:kongoimmo/main.dart' as app;

const demoPhone = String.fromEnvironment('DEMO_PHONE', defaultValue: '+243900000003');
const listingTitle = String.fromEnvironment('DEMO_LISTING', defaultValue: 'Villa F4 — Gombe');
const searchCommune = String.fromEnvironment('DEMO_COMMUNE', defaultValue: 'Gombe');

void main() {
  final binding = IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  binding.framePolicy = LiveTestWidgetsFlutterBindingFramePolicy.fullyLive;

  /// Laisse le temps réel s'écouler (réseau, animations) en continuant d'afficher.
  Future<void> wait(WidgetTester t, [int ms = 1200]) async {
    final end = DateTime.now().add(Duration(milliseconds: ms));
    while (DateTime.now().isBefore(end)) {
      await t.pump(const Duration(milliseconds: 50));
    }
  }

  /// Attend qu'un élément apparaisse (appels réseau).
  Future<void> waitFor(WidgetTester t, Finder f, {int timeoutMs = 20000}) async {
    final end = DateTime.now().add(Duration(milliseconds: timeoutMs));
    while (f.evaluate().isEmpty) {
      if (DateTime.now().isAfter(end)) {
        // Ce qui est à l'écran, pour comprendre l'échec dans les journaux.
        final texts = find.byType(Text).evaluate()
            .map((e) => (e.widget as Text).data)
            .whereType<String>()
            .toSet();
        final tips = find.byType(Tooltip).evaluate()
            .map((e) => (e.widget as Tooltip).message)
            .whereType<String>()
            .toSet();
        throw TestFailure('Introuvable après ${timeoutMs}ms : $f\n'
            'Textes à l\'écran : $texts\nInfobulles : $tips');
      }
      await t.pump(const Duration(milliseconds: 100));
    }
  }

  Future<void> tap(WidgetTester t, Finder f, {int pauseMs = 1200}) async {
    await waitFor(t, f);
    await t.ensureVisible(f.first);
    await t.pump(const Duration(milliseconds: 300));
    await t.tap(f.first, warnIfMissed: false);
    await wait(t, pauseMs);
  }

  Future<void> type(WidgetTester t, Finder f, String text) async {
    await waitFor(t, f);
    await t.tap(f.first, warnIfMissed: false);
    await wait(t, 400);
    // Saisie progressive, pour que la frappe se voie dans la vidéo.
    for (var i = 1; i <= text.length; i++) {
      await t.enterText(f.first, text.substring(0, i));
      await t.pump(const Duration(milliseconds: 60));
    }
    await wait(t, 600);
  }

  /// Onglet de la barre du bas (les libellés non sélectionnés sont masqués).
  Finder nav(String label) => find.descendant(
      of: find.byType(NavigationBar), matching: find.byTooltip(label));

  Future<void> back(WidgetTester t) async {
    await t.pageBack();
    await wait(t, 1200);
  }

  testWidgets('Parcours App Review', (t) async {
    app.main();
    await wait(t, 3000); // écran d'accueil (splash)

    // 1. Connexion (code à usage unique, renvoyé par le serveur de test).
    await tap(t, find.text("J'ai déjà un compte"));
    await type(t, find.byType(TextField), demoPhone);
    await tap(t, find.byType(Checkbox), pauseMs: 600);
    // Jusqu'à 3 essais si le serveur de test répond lentement.
    for (var i = 0; i < 3; i++) {
      await tap(t, find.text('Recevoir le code'), pauseMs: 2000);
      try {
        await waitFor(t, find.textContaining('Code dev :'), timeoutMs: 8000);
        break;
      } on TestFailure {
        if (i == 2) rethrow;
      }
    }
    final codeText = (find.textContaining('Code dev :').evaluate().first.widget as Text).data!;
    final code = RegExp(r'\d{6}').firstMatch(codeText)!.group(0)!;
    // Le 6e chiffre déclenche la connexion automatiquement.
    await type(t, find.byType(TextField), code);
    await wait(t, 2000);
    if (find.text('Se connecter').evaluate().isNotEmpty) {
      await tap(t, find.text('Se connecter'), pauseMs: 2000);
    }

    // Création du code PIN (deux fois).
    for (var round = 0; round < 2; round++) {
      for (final d in ['1', '2', '3', '4']) {
        await tap(t, find.widgetWithText(ElevatedButton, d), pauseMs: 350);
      }
      await wait(t, 1500);
    }

    // 2. Accueil puis recherche.
    await waitFor(t, find.text('BIENS EN VEDETTE'));
    await wait(t, 2500);
    await tap(t, nav('Recherche'));
    await type(t, find.byType(TextField), searchCommune);
    await tap(t, find.text('⚙'));
    await tap(t, find.text('Appliquer'), pauseMs: 2500);

    // 3. Fiche d'un bien, favori, signalement de l'annonce.
    await tap(t, find.text(listingTitle), pauseMs: 2500);
    await t.drag(find.byType(ListView).first, const Offset(0, -400));
    await wait(t, 1500);
    await t.drag(find.byType(ListView).first, const Offset(0, 400));
    await wait(t, 1000);
    await tap(t, find.byTooltip('Ajouter aux favoris'), pauseMs: 2000);
    await tap(t, find.byTooltip('Options'));
    await tap(t, find.text('Signaler cette annonce'));
    await tap(t, find.text('Informations incorrectes (prix, photos…)'), pauseMs: 2500);

    // 4. Message au propriétaire, puis signalement et blocage de l'utilisateur.
    await tap(t, find.text('💬 Contacter le propriétaire'), pauseMs: 2500);
    await type(t, find.byType(TextField),
        'Bonjour, ce bien est-il toujours disponible ? Je souhaite le visiter samedi.');
    await tap(t, find.byIcon(Icons.send), pauseMs: 2500);
    await tap(t, find.byTooltip('Options'));
    await tap(t, find.text('Signaler'));
    await tap(t, find.text("Arnaque ou demande d'argent suspecte"), pauseMs: 2500);
    await tap(t, find.byTooltip('Options'));
    await tap(t, find.text('Bloquer cet utilisateur'));
    await tap(t, find.text('Bloquer'), pauseMs: 2500);
    await back(t); // conversation → fiche
    await back(t); // fiche → résultats de recherche

    // 5. Favoris, onglet Confiance.
    await tap(t, nav('Accueil'));
    await tap(t, find.text('Mes favoris'), pauseMs: 2500);
    await back(t);
    await tap(t, nav('Confiance'), pauseMs: 2500);
    await t.drag(find.byType(ListView).first, const Offset(0, -500));
    await wait(t, 2500);

    // 6. Suppression du compte.
    await tap(t, nav('Profil'), pauseMs: 2000);
    final del = find.text('Supprimer mon compte');
    await waitFor(t, del);
    await t.scrollUntilVisible(del.first, 200, scrollable: find.byType(Scrollable).first);
    await wait(t, 1000);
    await tap(t, del.first, pauseMs: 2500);
    await tap(t, find.text('Supprimer définitivement'), pauseMs: 3000);
    await waitFor(t, find.text('Recevoir le code'));
    await wait(t, 3000);
  });
}
