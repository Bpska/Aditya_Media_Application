import 'package:material_ui/material_ui.dart';

/// Static catalog of the 12 rasi (zodiac signs), Odia-first per the design
/// spec's 3x4 grid + "My Rasi" picker. Matched against `RasiModel.rasi`
/// (English key, e.g. "Mesha") as published by the astrology backend.
class RasiEntry {
  const RasiEntry({
    required this.key,
    required this.odia,
    required this.english,
    required this.icon,
  });
  final String key;
  final String odia;
  final String english;
  final IconData icon;
}

class RasiCatalog {
  RasiCatalog._();

  static const List<RasiEntry> all = [
    RasiEntry(
      key: 'Mesha',
      odia: 'ମେଷ',
      english: 'Aries',
      icon: Icons.whatshot_rounded,
    ),
    RasiEntry(
      key: 'Vrishabha',
      odia: 'ବୃଷ',
      english: 'Taurus',
      icon: Icons.landscape_rounded,
    ),
    RasiEntry(
      key: 'Mithuna',
      odia: 'ମିଥୁନ',
      english: 'Gemini',
      icon: Icons.people_alt_rounded,
    ),
    RasiEntry(
      key: 'Karkata',
      odia: 'କର୍କଟ',
      english: 'Cancer',
      icon: Icons.water_rounded,
    ),
    RasiEntry(
      key: 'Simha',
      odia: 'ସିଂହ',
      english: 'Leo',
      icon: Icons.pets_rounded,
    ),
    RasiEntry(
      key: 'Kanya',
      odia: 'କନ୍ୟା',
      english: 'Virgo',
      icon: Icons.eco_rounded,
    ),
    RasiEntry(
      key: 'Tula',
      odia: 'ତୁଳା',
      english: 'Libra',
      icon: Icons.balance_rounded,
    ),
    RasiEntry(
      key: 'Vrischika',
      odia: 'ବୃଶ୍ଚିକ',
      english: 'Scorpio',
      icon: Icons.bug_report_rounded,
    ),
    RasiEntry(
      key: 'Dhanu',
      odia: 'ଧନୁ',
      english: 'Sagittarius',
      icon: Icons.sports_martial_arts_rounded,
    ),
    RasiEntry(
      key: 'Makara',
      odia: 'ମକର',
      english: 'Capricorn',
      icon: Icons.terrain_rounded,
    ),
    RasiEntry(
      key: 'Kumbha',
      odia: 'କୁମ୍ଭ',
      english: 'Aquarius',
      icon: Icons.water_drop_rounded,
    ),
    RasiEntry(
      key: 'Meena',
      odia: 'ମୀନ',
      english: 'Pisces',
      icon: Icons.set_meal_rounded,
    ),
  ];

  static RasiEntry? find(String key) {
    final normalized = key.trim().toLowerCase();
    final alias = switch (normalized) {
      'brusha' || 'vrushabha' => 'vrishabha',
      'bicha' || 'vrishchika' => 'vrischika',
      'mina' => 'meena',
      'karka' => 'karkata',
      'vrushchika' => 'vrischika',
      _ => normalized,
    };
    for (final sign in all) {
      if (sign.key.toLowerCase() == alias ||
          sign.english.toLowerCase() == alias ||
          sign.odia == key.trim()) {
        return sign;
      }
    }
    return null;
  }

  static RasiEntry byKey(String key) => find(key) ?? all.first;
}
