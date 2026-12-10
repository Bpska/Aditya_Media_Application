import 'package:flutter/widgets.dart';

class AppLanguage extends InheritedWidget {
  const AppLanguage({required this.code, required super.child, super.key});
  final String code;

  static const _labels = <String, (String, String)>{
    'Community': ('ସମୁଦାୟ', 'समुदाय'),
    'News': ('ଖବର', 'समाचार'),
    'Home': ('ମୁଖ୍ୟପୃଷ୍ଠା', 'होम'),
    'Shorts': ('ଶର୍ଟ୍ସ', 'शॉर्ट्स'),
    'Rasi': ('ରାଶି', 'राशि'),
    'Services': ('ସେବା', 'सेवाएँ'),
    'Profile & Settings': ('ପ୍ରୋଫାଇଲ୍ ଓ ସେଟିଂସ୍', 'प्रोफ़ाइल और सेटिंग्स'),
    'Daily Horoscope': ('ଦୈନିକ ରାଶିଫଳ', 'दैनिक राशिफल'),
    'My Rasi': ('ମୋ ରାଶି', 'मेरी राशि'),
    'Followed Troupes': ('ଅନୁସରଣ କରୁଥିବା ଦଳ', 'फ़ॉलो किए गए दल'),
    'Language': ('ଭାଷା', 'भाषा'),
    'Dark Mode': ('ଡାର୍କ ମୋଡ୍', 'डार्क मोड'),
    'Notification Preferences': ('ବିଜ୍ଞପ୍ତି ପସନ୍ଦ', 'सूचना प्राथमिकताएँ'),
    'Night Mode Reminder': ('ରାତିର ସ୍ମାରକ', 'रात का रिमाइंडर'),
    'Daily Jatra Quiz': ('ଦୈନିକ ଯାତ୍ରା କୁଇଜ୍', 'दैनिक जात्रा क्विज़'),
    'Community Poll': ('ସମୁଦାୟ ମତଦାନ', 'सामुदायिक मतदान'),
    'Jatra Event Calendar': ('ଯାତ୍ରା କ୍ୟାଲେଣ୍ଡର', 'जात्रा कार्यक्रम'),
    'Greeting Card Studio': (
      'ଶୁଭେଚ୍ଛା କାର୍ଡ ଷ୍ଟୁଡିଓ',
      'शुभकामना कार्ड स्टूडियो',
    ),
    'Kalyan Bima Insurance': ('କଲ୍ୟାଣ ବୀମା', 'कल्याण बीमा'),
    'Rewards': ('ପୁରସ୍କାର', 'इनाम'),
    'Village Directory': ('ଗ୍ରାମ ତାଲିକା', 'ग्राम निर्देशिका'),
    'All': ('ସମସ୍ତ', 'सभी'),
    'Posts': ('ପୋଷ୍ଟ', 'पोस्ट'),
    'Videos': ('ଭିଡିଓ', 'वीडियो'),
    'Blogs': ('ବ୍ଲଗ୍', 'ब्लॉग'),
    'All 12 Signs': ('ସମସ୍ତ ୧୨ ରାଶି', 'सभी 12 राशियाँ'),
    'Privacy & Terms': ('ଗୋପନୀୟତା ଓ ସର୍ତ୍ତାବଳୀ', 'गोपनीयता और शर्तें'),
    'YOUR SIGN': ('ଆପଣଙ୍କ ରାଶି', 'आपकी राशि'),
    'Share': ('ସେୟାର', 'शेयर'),
    'Auditions': ('ଅଡିସନ୍', 'ऑडिशन'),
    'Acting Auditions': ('ଅଭିନୟ ଅଡିସନ୍', 'अभिनय ऑडिशन'),
    'Welcome to Aditya Media': ('ଆଦିତ୍ୟ ମିଡ଼ିଆକୁ ସ୍ୱାଗତ', 'आदित्य मीडिया में स्वागत है'),
    'Apply': ('ଆବେଦନ', 'आवेदन'),
    'Comment': ('ମନ୍ତବ୍ୟ', 'टिप्पणी'),
  };

  static String text(BuildContext context, String label) {
    final code = context
        .dependOnInheritedWidgetOfExactType<AppLanguage>()
        ?.code;
    final value = _labels[label];
    if (value == null) return label;
    return switch (code) {
      'od' => value.$1,
      'hi' => value.$2,
      _ => label,
    };
  }

  @override
  bool updateShouldNotify(AppLanguage oldWidget) => code != oldWidget.code;
}
