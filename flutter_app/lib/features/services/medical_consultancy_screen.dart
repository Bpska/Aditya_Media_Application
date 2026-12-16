import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/config/app_language.dart';
import '../../core/config/env.dart';
import '../../core/network/dio_client.dart';
import '../../core/theme/app_colors.dart';
import '../../providers/app_providers.dart';
import '../../providers/auth_controller.dart';
import '../../widgets/design_widgets.dart';

final _amaSariraProvider = FutureProvider<Map<String, dynamic>>((ref) async {
  try {
    final res = await ref.watch(dioClientProvider).dio.get('/home/settings');
    final data = DioClient.unwrap(res);
    if (data is Map<String, dynamic> && data['health.amaSarira'] is Map) {
      return Map<String, dynamic>.from(data['health.amaSarira'] as Map);
    }
  } catch (_) {}
  return const {};
});

class MedicalConsultancyScreen extends ConsumerStatefulWidget {
  const MedicalConsultancyScreen({super.key});

  @override
  ConsumerState<MedicalConsultancyScreen> createState() =>
      _MedicalConsultancyScreenState();
}

class _MedicalConsultancyScreenState
    extends ConsumerState<MedicalConsultancyScreen> {
  bool _busy = false;
  int _tab = 0; // 0: Body Parts, 1: Guidelines, 2: Diseases (Rogo)

  static const _defaultBodyParts = [
    (
      odName: 'ମସ୍ତିଷ୍କ',
      enName: 'Brain',
      asset: 'assets/body_parts/part_0.png',
      odShort: 'ଶରୀରର ସମସ୍ତ କାର୍ଯ୍ୟ ଓ ଚିନ୍ତାଶକ୍ତିକୁ ନିୟନ୍ତ୍ରଣ କରେ।',
      enShort: 'Controls thoughts, memory, movement, and body functions.',
      odFunction:
          'ମସ୍ତିଷ୍କ ହେଉଛି ଆମ ଶରୀରର ମୁଖ୍ୟ ନିୟନ୍ତ୍ରଣ କେନ୍ଦ୍ର। ଏହା ସ୍ମୃତିଶକ୍ତି, ଭାବନା, ନିଶ୍ୱାସ-ପ୍ରଶ୍ୱାସ ଏବଂ ଅଙ୍ଗପ୍ରତ୍ୟଙ୍ଗର ଗତିବିଧିକୁ ପରିଚାଳନା କରେ।',
      enFunction:
          'The brain is the central command center of the human body, managing memory, emotions, speech, balance, and every involuntary organ activity.',
      odCare:
          '• ପ୍ରତିଦିନ ୭-୮ ଘଣ୍ଟା ଭଲ ନିଦ୍ରା ନିଅନ୍ତୁ।\n• ଯୋଗ, ପ୍ରାଣାୟାମ ଓ ବାଦାମ/ଅଖରୋଟ୍ ଖାଆନ୍ତୁ।\n• ଅତ୍ୟଧିକ ମାନସିକ ଚାପ ଓ ମୋବାଇଲ୍ ସ୍କ୍ରିନ୍ କମ କରନ୍ତୁ।',
      enCare:
          '• Get 7–8 hours of quality sleep daily.\n• Practice pranayama, stay hydrated, and eat omega-rich foods.\n• Limit chronic stress and late-night screen exposure.',
      odWarning:
          'ବାରମ୍ବାର ମୁଣ୍ଡବିନ୍ଧା, ମୁଣ୍ଡ ବୁଲାଇବା, ସ୍ମୃତି ହ୍ରାସ ବା ହଠାତ୍ ଦୁର୍ବଳତା ଅନୁଭବ ହେଲେ ଡାକ୍ତରଙ୍କୁ ଦେଖାନ୍ତୁ।',
      enWarning:
          'Consult a doctor for persistent severe headaches, dizziness, sudden numbness, or memory lapses.',
    ),
    (
      odName: 'ହୃଦୟ',
      enName: 'Heart',
      asset: 'assets/body_parts/part_1.png',
      odShort: 'ସମଗ୍ର ଶରୀରକୁ ରକ୍ତ ଓ ଅମ୍ଳଜାନ ପମ୍ପ କରେ।',
      enShort: 'Pumps oxygen-rich blood continuously across the body.',
      odFunction:
          'ହୃଦୟ ପ୍ରତି ମିନିଟରେ ୬୦-୧୦୦ ଥର ସ୍ପନ୍ଦିତ ହୋଇ ସମଗ୍ର ଶରୀରର କୋଷଗୁଡ଼ିକୁ ରକ୍ତ ଓ ପୋଷକ ତତ୍ତ୍ୱ ପହଞ୍ଚାଏ।',
      enFunction:
          'The heart beats 60–100 times per minute, circulating oxygenated blood and essential nutrients to every organ and tissue.',
      odCare:
          '• କମ୍ ତେଲ ଓ କମ୍ ଲୁଣ ଥିବା ଖାଦ୍ୟ ଖାଆନ୍ତୁ।\n• ପ୍ରତିଦିନ ୩୦ ମିନିଟ୍ ଚାଲିବା ବା ବ୍ୟାୟାମ କରନ୍ତୁ।\n• ଧୂମପାନ ଓ ଅତ୍ୟଧିକ ଚର୍ବିଯୁକ୍ତ ଖାଦ୍ୟରୁ ଦୂରେଇ ରୁହନ୍ତୁ।',
      enCare:
          '• Follow a low-salt, low-saturated-fat diet with fresh greens.\n• Walk or exercise at least 30 minutes daily.\n• Avoid smoking and monitor blood pressure regularly.',
      odWarning:
          'ଛାତିରେ ଯନ୍ତ୍ରଣା, ଶ୍ୱାସକଷ୍ଟ, ଅସ୍ୱାଭାବିକ ହୃଦସ୍ପନ୍ଦନ ବା ବାମ ହାତରେ ଯନ୍ତ୍ରଣା ହେଲେ ତୁରନ୍ତ ଡାକ୍ତରଙ୍କ ପରାମର୍ଶ ନିଅନ୍ତୁ।',
      enWarning:
          'Seek immediate medical help for chest pain, shortness of breath, palpitations, or pain radiating to the arm/jaw.',
    ),
    (
      odName: 'ଫୁସଫୁସ',
      enName: 'Lungs',
      asset: 'assets/body_parts/part_2.png',
      odShort: 'ଶ୍ୱାସକ୍ରିୟା ମାଧ୍ୟମରେ ଶରୀରକୁ ଅମ୍ଳଜାନ ଯୋଗାଏ।',
      enShort: 'Delivers oxygen to blood and removes carbon dioxide.',
      odFunction:
          'ଫୁସଫୁସ ବାୟୁମଣ୍ଡଳରୁ ଅମ୍ଳଜାନ ଗ୍ରହଣ କରି ରକ୍ତରେ ମିଶାଏ ଏବଂ ଶରୀରରୁ ଅଙ୍ଗାରକାମ୍ଳ ବାହାର କରେ।',
      enFunction:
          'The lungs absorb fresh oxygen with every breath into the bloodstream and expel carbon dioxide waste.',
      odCare:
          '• ଧୂଳି, ଧୂଆଁ ଓ ପ୍ରଦୂଷଣରୁ ରକ୍ଷା ପାଇବା ପାଇଁ ମାସ୍କ ବ୍ୟବହାର କରନ୍ତୁ।\n• ପ୍ରତିଦିନ ସକାଳେ ଗଭୀର ଶ୍ୱାସ ବ୍ୟାୟାମ (ଅନୁଲୋମ-ବିଲୋମ) କରନ୍ତୁ।\n• ଧୂମପାନ ସମ୍ପୂର୍ଣ୍ଣ ବର୍ଜନ କରନ୍ତୁ।',
      enCare:
          '• Avoid tobacco smoke and wear a mask in dusty/polluted areas.\n• Practice deep breathing exercises every morning.\n• Stay active to improve lung capacity.',
      odWarning:
          'ଦୀର୍ଘଦିନ ଧରି କାଶ, ଶ୍ୱାସ ନେବାରେ କଷ୍ଟ ବା ଛାତିରେ ଘର୍ଘର ଶବ୍ଦ ହେଲେ ଡାକ୍ତରଙ୍କୁ ଦେଖାନ୍ତୁ।',
      enWarning:
          'Consult a doctor for persistent cough, wheezing, chest tightness, or difficulty breathing.',
    ),
    (
      odName: 'ଯକୃତ',
      enName: 'Liver',
      asset: 'assets/body_parts/part_3.png',
      odShort: 'ଖାଦ୍ୟ ହଜମ ଓ ଶରୀରରୁ ବିଷାକ୍ତ ପଦାର୍ଥ ନିଷ୍କାସନ କରେ।',
      enShort: 'Filters toxins, aids digestion, and stores vital energy.',
      odFunction:
          'ଯକୃତ ପିତ୍ତରସ ତିଆରି କରି ଖାଦ୍ୟ ହଜମରେ ସାହାଯ୍ୟ କରେ, ରକ୍ତ ପରିଷ୍କାର କରେ ଏବଂ ଭିଟାମିନ୍ ସଞ୍ଚୟ କରେ।',
      enFunction:
          'The liver produces bile for fat digestion, detoxifies blood, regulates metabolism, and stores essential vitamins and glycogen.',
      odCare:
          '• ବିଶୁଦ୍ଧ ପାଣି ପିଅନ୍ତୁ ଓ ସତେଜ ଫଳ-ପନିପରିବା ଖାଆନ୍ତୁ।\n• ମଦ୍ୟପାନ ଓ ଅତ୍ୟଧିକ ଛଣାଛଣି ଖାଦ୍ୟ ବର୍ଜନ କରନ୍ତୁ।\n• ଡାକ୍ତରଙ୍କ ବିନା ପରାମର୍ଶରେ ଅତ୍ୟଧିକ ଔଷଧ ଖାଆନ୍ତୁ ନାହିଁ।',
      enCare:
          '• Drink clean water and eat fiber-rich fruits and vegetables.\n• Avoid alcohol and excessive fried/processed foods.\n• Never self-medicate with heavy painkillers.',
      odWarning:
          'ଆଖି ବା ଚର୍ମ ହଳଦିଆ ପଡ଼ିବା (ଜଣ୍ଡିସ୍), ପେଟର ଡାହାଣ ପାଖରେ ଯନ୍ତ୍ରଣା ବା ଭୋକ ନ ଲାଗିଲେ ଡାକ୍ତରଙ୍କୁ ଦେଖାନ୍ତୁ।',
      enWarning:
          'See a doctor for yellowing of eyes/skin (jaundice), upper-right abdominal pain, dark urine, or persistent fatigue.',
    ),
    (
      odName: 'ବୃକ୍କ',
      enName: 'Kidneys',
      asset: 'assets/body_parts/part_4.png',
      odShort: 'ରକ୍ତ ପରିଷ୍କାର କରି ଜଳ ସନ୍ତୁଳନ ରକ୍ଷା କରେ।',
      enShort: 'Filters blood waste and balances fluids & electrolytes.',
      odFunction:
          'ଦୁଇଟି ବୃକ୍କ ରକ୍ତରୁ ଅଦରକାରୀ ବର୍ଜ୍ୟବସ୍ତୁ ଓ ଅତିରିକ୍ତ ଜଳ ଛାଣି ପରିସ୍ରା ମାଧ୍ୟମରେ ବାହାର କରେ।',
      enFunction:
          'The kidneys filter waste products and excess fluid from the blood to produce urine while regulating blood pressure and minerals.',
      odCare:
          '• ପ୍ରତିଦିନ ୮-୧୦ ଗ୍ଲାସ୍ ବିଶୁଦ୍ଧ ପାଣି ପିଅନ୍ତୁ।\n• ରକ୍ତଚାପ ଓ ମଧୁମେହକୁ ନିୟନ୍ତ୍ରଣରେ ରଖନ୍ତୁ।\n• କମ୍ ଲୁଣ ଓ ସନ୍ତୁଳିତ ପ୍ରୋଟିନ୍ ସେବନ କରନ୍ତୁ।',
      enCare:
          '• Drink 8–10 glasses of clean water daily.\n• Keep blood sugar and blood pressure under control.\n• Reduce excess sodium and packaged snacks.',
      odWarning:
          'ପରିସ୍ରାରେ ପୋଡ଼ାଜଳା, ଗୋଡ଼ ବା ଆଖି ତଳ ଫୁଲିବା ବା ପିଠି ତଳେ ଯନ୍ତ୍ରଣା ହେଲେ ଡାକ୍ତରଙ୍କୁ ପରାମର୍ଶ କରନ୍ତୁ।',
      enWarning:
          'Consult a doctor for swelling in feet/ankles, painful urination, foamy urine, or lower back pain.',
    ),
    (
      odName: 'ପାକସ୍ଥଳୀ',
      enName: 'Stomach',
      asset: 'assets/body_parts/part_5.png',
      odShort: 'ଖାଦ୍ୟ ପାଚନ ଓ ପୋଷକ ତତ୍ତ୍ୱ ଶୋଷଣ କରେ।',
      enShort: 'Breaks down food and supports healthy digestion.',
      odFunction:
          'ପାକସ୍ଥଳୀ ପାଚକ ରସ ସାହାଯ୍ୟରେ ଖାଦ୍ୟକୁ ଭାଙ୍ଗି ଶରୀର ପାଇଁ ଆବଶ୍ୟକ ଶକ୍ତି ଓ ପୋଷକ ତତ୍ତ୍ୱ ପ୍ରସ୍ତୁତ କରେ।',
      enFunction:
          'The stomach mixes food with digestive enzymes and acids to break down nutrients for absorption in the intestines.',
      odCare:
          '• ଠିକ୍ ସମୟରେ ଖାଦ୍ୟ ଖାଆନ୍ତୁ ଓ ଭଲ ଭାବେ ଚୋବାଇ ଖାଆନ୍ତୁ।\n• ଅତ୍ୟଧିକ ମସଲାଯୁକ୍ତ ଓ ବାସି ଖାଦ୍ୟରୁ ଦୂରେଇ ରୁହନ୍ତୁ।\n• ଦହି, ପଇଡ଼ ପାଣି ଓ ଫାଇବର୍ ଯୁକ୍ତ ଖାଦ୍ୟ ସାମିଲ କରନ୍ତୁ।',
      enCare:
          '• Eat meals on time and chew food thoroughly.\n• Avoid stale, overly spicy, or late-night heavy meals.\n• Include probiotics like curd and fiber-rich foods.',
      odWarning:
          'ବାରମ୍ବାର ଏସିଡିଟି, ପେଟ ଯନ୍ତ୍ରଣା, ବାନ୍ତି ବା ହଜମ ସମସ୍ୟା ଲାଗି ରହିଲେ ଡାକ୍ତରଙ୍କୁ ଦେଖାନ୍ତୁ।',
      enWarning:
          'See a doctor for recurring acidity, severe stomach pain, persistent nausea, or unexplained weight loss.',
    ),
    (
      odName: 'ଆଖି',
      enName: 'Eyes',
      asset: 'assets/body_parts/part_6.png',
      odShort: 'ଦୃଷ୍ଟିଶକ୍ତି ଓ ପରିବେଶ ଦେଖିବାରେ ସାହାଯ୍ୟ କରେ।',
      enShort: 'Captures light and delivers clear visual perception.',
      odFunction:
          'ଆଖି ଆଲୋକ ରଶ୍ମିକୁ ଗ୍ରହଣ କରି ମସ୍ତିଷ୍କକୁ ସଙ୍କେତ ପଠାଏ, ଯାହା ଫଳରେ ଆମେ ସ୍ପଷ୍ଟ ଭାବେ ଦେଖିପାରୁ।',
      enFunction:
          'The eyes focus light onto the retina and transmit visual signals to the brain for clear color and depth perception.',
      odCare:
          '• ଗାଜର, ପାଳଙ୍ଗ ଶାଗ ଓ ଭିଟାମିନ୍-ଏ ଯୁକ୍ତ ଖାଦ୍ୟ ଖାଆନ୍ତୁ।\n• ମୋବାଇଲ୍/କମ୍ପ୍ୟୁଟର ଦେଖିବା ସମୟରେ ୨୦-୨୦-୨୦ ନିୟମ ମାନନ୍ତୁ।\n• ଥଣ୍ଡା ବିଶୁଦ୍ଧ ପାଣିରେ ଆଖି ଧୁଅନ୍ତୁ।',
      enCare:
          '• Eat Vitamin A-rich foods like carrots, spinach, and papaya.\n• Follow the 20-20-20 rule when using screens.\n• Protect eyes from harsh UV sunlight and wash gently with clean water.',
      odWarning:
          'ଝାପ୍ସା ଦେଖାଯିବା, ଆଖି ଲାଲ୍ ପଡ଼ିବା, ଯନ୍ତ୍ରଣା ବା ପାଣି ବାହାରିଲେ ଚକ୍ଷୁ ବିଶେଷଜ୍ଞଙ୍କୁ ଦେଖାନ୍ତୁ।',
      enWarning:
          'Consult an eye specialist for blurry vision, redness, eye strain, pain, or sudden light flashes.',
    ),
    (
      odName: 'ଅସ୍ଥି ଓ ମେରୁଦଣ୍ଡ',
      enName: 'Bones & Spine',
      asset: 'assets/body_parts/part_7.png',
      odShort: 'ଶରୀରକୁ ଆକାର, ଶକ୍ତି ଓ ସୁରକ୍ଷା ପ୍ରଦାନ କରେ।',
      enShort: 'Supports posture, movement, and protects vital organs.',
      odFunction:
          'ଅସ୍ଥି ଓ ମେରୁଦଣ୍ଡ ଶରୀରକୁ ସିଧା ରଖେ, ଚାଲିବା-ବୁଲିବାରେ ସାହାଯ୍ୟ କରେ ଏବଂ ଭିତର ଅଙ୍ଗଗୁଡ଼ିକୁ ସୁରକ୍ଷା ଦିଏ।',
      enFunction:
          'The skeletal frame and spine provide structural support, enable smooth movement, protect internal organs, and store calcium.',
      odCare:
          '• କ୍ଷୀର, ଦହି, ମାଣ୍ଡିଆ ଓ କ୍ୟାଲସିୟମ୍ ଯୁକ୍ତ ଖାଦ୍ୟ ଖାଆନ୍ତୁ।\n• ସକାଳର କୋମଳ ସୂର୍ଯ୍ୟକିରଣରୁ ଭିଟାମିନ୍-ଡି ନିଅନ୍ତୁ।\n• ସିଧା ବସିବା ଅଭ୍ୟାସ କରନ୍ତୁ ଓ ନିୟମିତ ବ୍ୟାୟାମ କରନ୍ତୁ।',
      enCare:
          '• Consume calcium-rich foods (milk, ragi, leafy greens).\n• Get 15 minutes of morning sunlight for Vitamin D.\n• Maintain upright posture and do regular weight-bearing exercise.',
      odWarning:
          'ଗଣ୍ଠି ଯନ୍ତ୍ରଣା, ଅଣ୍ଟା ବା ବେକ ଯନ୍ତ୍ରଣା କିମ୍ବା ହାଡ଼ ଦୁର୍ବଳତା ଅନୁଭବ ହେଲେ ଡାକ୍ତରଙ୍କୁ ଦେଖାନ୍ତୁ।',
      enWarning:
          'Consult a doctor for persistent joint pain, chronic back/neck stiffness, or frequent fractures.',
    ),
    (
      odName: 'କାନ',
      enName: 'Ear',
      asset: 'assets/body_parts/part_8.png',
      odShort: 'ଶ୍ରବଣ ଶକ୍ତି ଏବଂ ଶରୀରର ସନ୍ତୁଳନ ରକ୍ଷା କରେ।',
      enShort: 'Enables hearing and maintains inner body balance.',
      odFunction:
          'କାନ ଶବ୍ଦ ତରଙ୍ଗକୁ ଗ୍ରହଣ କରି ମସ୍ତିଷ୍କକୁ ପଠାଏ ଏବଂ ଭିତର କାନ ଶରୀରର ସନ୍ତୁଳନ (balance) ବଜାୟ ରଖେ।',
      enFunction:
          'The ear converts sound waves into signals for the brain and houses the vestibular system that controls physical balance.',
      odCare:
          '• ଉଚ୍ଚ ଶବ୍ଦ ଓ ଇୟରଫୋନ୍‌ର ଅତ୍ୟଧିକ ବ୍ୟବହାର କମ୍ କରନ୍ତୁ।\n• କାନ ଭିତରେ ତୀକ୍ଷ୍ଣ ବସ୍ତୁ ବା କାଠି ପୂରାନ୍ତୁ ନାହିଁ।\n• ଗାଧୋଇବା ପରେ କାନ ବାହାରକୁ ନରମ ତଉଲିଆରେ ପୋଛନ୍ତୁ।',
      enCare:
          '• Keep headphone volume moderate to protect hearing.\n• Never insert sharp objects or deep cotton swabs into the ear canal.\n• Gently dry outer ears after bathing.',
      odWarning:
          'କାନ ଯନ୍ତ୍ରଣା, ପାଣି/ପୂଜ ବାହାରିବା, କାନରେ ଶବ୍ଦ ଶୁଭିବା ବା ଶୁଣିବାରେ ଅସୁବିଧା ହେଲେ ENT ଡାକ୍ତରଙ୍କୁ ଦେଖାନ୍ତୁ।',
      enWarning:
          'See an ENT specialist for ear pain, fluid discharge, ringing (tinnitus), or sudden hearing loss.',
    ),
    (
      odName: 'ଦାନ୍ତ ଓ ମୁଖ',
      enName: 'Teeth & Mouth',
      asset: 'assets/body_parts/part_9.png',
      odShort: 'ଖାଦ୍ୟ ଚୋବାଇବା ଓ ସ୍ପଷ୍ଟ କଥାବାର୍ତ୍ତାରେ ସାହାଯ୍ୟ କରେ।',
      enShort: 'Chews food for digestion and aids clear speech.',
      odFunction:
          'ଦାନ୍ତ ଖାଦ୍ୟକୁ ଛୋଟ ଛୋଟ ଖଣ୍ଡରେ ଭାଙ୍ଗି ହଜମ ପ୍ରକ୍ରିୟା ଆରମ୍ଭ କରେ ଏବଂ ସ୍ପଷ୍ଟ ଉଚ୍ଚାରଣରେ ସାହାଯ୍ୟ କରେ।',
      enFunction:
          'Teeth break down food into digestible pieces, support jaw structure, and help produce clear speech.',
      odCare:
          '• ଦିନକୁ ଦୁଇଥର (ସକାଳ ଓ ରାତି) ନରମ ବ୍ରସ୍‌ରେ ଦାନ୍ତ ଘଷନ୍ତୁ।\n• ମିଠା ଖାଇବା ପରେ ପାଣିରେ କୁଳି କରନ୍ତୁ।\n• ପାନ, ଗୁଟଖା ଓ ତମାଖୁ ସମ୍ପୂର୍ଣ୍ଣ ବର୍ଜନ କରନ୍ତୁ।',
      enCare:
          '• Brush twice daily with fluoride toothpaste and clean your tongue.\n• Rinse after sugary snacks and limit tobacco/paan.\n• Schedule a dental check-up every 6 months.',
      odWarning:
          'ଦାନ୍ତ ବିନ୍ଧା, ମାଢ଼ିରୁ ରକ୍ତ ବାହାରିବା, ମୁହଁରେ ଘା’ ବା ଥଣ୍ଡା-ଗରମ ଲାଗିଲେ ଦନ୍ତ ଚିକିତ୍ସକଙ୍କୁ ଦେଖାନ୍ତୁ।',
      enWarning:
          'Consult a dentist for toothache, bleeding gums, persistent mouth ulcers, or sensitivity.',
    ),
    (
      odName: 'ଚର୍ମ',
      enName: 'Skin',
      asset: 'assets/body_parts/part_10.png',
      odShort: 'ଶରୀରର ସବୁଠାରୁ ବଡ଼ ସୁରକ୍ଷା କବଚ।',
      enShort: 'The body’s largest protective barrier against germs.',
      odFunction:
          'ଚର୍ମ ବାହ୍ୟ ଜୀବାଣୁ, ଧୂଳି ଓ ସୂର୍ଯ୍ୟକିରଣରୁ ଶରୀରକୁ ରକ୍ଷା କରେ ଏବଂ ଝାଳ ମାଧ୍ୟମରେ ଶରୀରର ତାପମାତ୍ରା ନିୟନ୍ତ୍ରଣ କରେ।',
      enFunction:
          'Skin shields internal organs from infections and UV rays, regulates body temperature, and enables sense of touch.',
      odCare:
          '• ପ୍ରତିଦିନ ପରିଷ୍କାର ପାଣିରେ ଗାଧାନ୍ତୁ ଓ ପ୍ରଚୁର ପାଣି ପିଅନ୍ତୁ।\n• ଖରାରେ ବାହାରିବା ସମୟରେ ଛତା ବା ସନସ୍କ୍ରିନ୍ ବ୍ୟବହାର କରନ୍ତୁ।\n• ଭିଟାମିନ୍-ସି ଓ ଇ ଯୁକ୍ତ ଫଳ ଖାଆନ୍ତୁ।',
      enCare:
          '• Keep skin clean, moisturized, and well hydrated.\n• Protect from strong midday sun using shade or sunscreen.\n• Eat antioxidant-rich fruits and avoid harsh unprescribed creams.',
      odWarning:
          'ଅତ୍ୟଧିକ କୁଣ୍ଡାଇ ହେବା, ନାଲି ଦାଗ, ଫୋଟକା ବା ଚର୍ମ ରଙ୍ଗ ପରିବର୍ତ୍ତନ ହେଲେ ଚର୍ମ ବିଶେଷଜ୍ଞଙ୍କୁ ଦେଖାନ୍ତୁ।',
      enWarning:
          'Consult a dermatologist for persistent rashes, fungal infections, sudden spots, or severe itching.',
    ),
    (
      odName: 'ଗଳା ଓ ଥାଇରଏଡ୍',
      enName: 'Throat & Thyroid',
      asset: 'assets/body_parts/part_11.png',
      odShort: 'ହରମୋନ୍ ସନ୍ତୁଳନ, ସ୍ୱର ଓ ଗିଳିବାରେ ସାହାଯ୍ୟ କରେ।',
      enShort: 'Regulates metabolism hormones, voice, and swallowing.',
      odFunction:
          'ଗଳାରେ ଥିବା ଥାଇରଏଡ୍ ଗ୍ରନ୍ଥି ଶରୀରର ଶକ୍ତି, ଓଜନ ଓ ହରମୋନ୍ ସନ୍ତୁଳନ ରକ୍ଷା କରେ ଏବଂ ସ୍ୱରଯନ୍ତ୍ର କଥା କହିବାରେ ସାହାଯ୍ୟ କରେ।',
      enFunction:
          'The thyroid gland secretes hormones that govern metabolism and energy, while the throat supports swallowing and speech.',
      odCare:
          '• ଆୟୋଡିନ୍ ଯୁକ୍ତ ଲୁଣ ସୀମିତ ପରିମାଣରେ ବ୍ୟବହାର କରନ୍ତୁ।\n• ଗଳା ଦରଜ ହେଲେ ଉଷୁମ ଲୁଣ ପାଣିରେ ଗାର୍ଗଲ୍ କରନ୍ତୁ।\n• ନିୟମିତ ଥାଇରଏଡ୍ (TSH) ପରୀକ୍ଷା କରାନ୍ତୁ।',
      enCare:
          '• Use iodized salt in moderation and eat balanced iodine-rich foods.\n• Gargle with warm salt water for mild throat irritation.\n• Get periodic TSH checks if you feel unexplained fatigue.',
      odWarning:
          'ଗଳା ଫୁଲିବା, ସ୍ୱର ବସିଯିବା, ହଠାତ୍ ଓଜନ ବଢ଼ିବା/କମିବା ବା ଗିଳିବାରେ କଷ୍ଟ ହେଲେ ଡାକ୍ତରଙ୍କୁ ଦେଖାନ୍ତୁ।',
      enWarning:
          'See a doctor for neck swelling, persistent hoarseness, difficulty swallowing, or sudden weight changes.',
    ),
  ];

  static const _defaultGuidelines = [
    (
      odTitle: 'ପ୍ରତିଦିନ ୮-୧୦ ଗ୍ଲାସ୍ ବିଶୁଦ୍ଧ ପାଣି ପିଅନ୍ତୁ',
      enTitle: 'Drink 8–10 Glasses of Clean Water Daily',
      odBody: 'ଶରୀରକୁ ହାଇଡ୍ରେଟେଡ୍ ରଖିବା ପାଇଁ ସକାଳୁ ଉଠି ଉଷୁମ ପାଣି ପିଅନ୍ତୁ ଏବଂ ଦିନସାରା ନିୟମିତ ପାଣି ପିଅନ୍ତୁ।',
      enBody: 'Start your morning with warm water and stay hydrated throughout the day for healthy kidneys and glowing skin.',
      asset: 'assets/body_parts/guide_0.png',
    ),
    (
      odTitle: 'ସୁଷମ ଖାଦ୍ୟ ଓ ସବୁଜ ପନିପରିବା',
      enTitle: 'Balanced Indian Diet & Leafy Greens',
      odBody: 'ପ୍ରତିଦିନ ଖାଦ୍ୟରେ ଶାଗ, ଫଳ, ଡାଲି, ସାଲାଡ୍ ଓ କମ୍ ତେଲ-ମସଲା ବ୍ୟବହାର କରନ୍ତୁ।',
      enBody: 'Include fresh leafy greens, dal, seasonal fruits, and salads while reducing excess oil, sugar, and salt.',
      asset: 'assets/body_parts/guide_1.png',
    ),
    (
      odTitle: 'ଦୈନିକ ୩୦ ମିନିଟ୍ ବ୍ୟାୟାମ ଓ ଯୋଗ',
      enTitle: '30 Minutes of Morning Walk & Yoga',
      odBody: 'ସକାଳେ ଚାଲିବା ଓ ପ୍ରାଣାୟାମ କରିବା ଦ୍ୱାରା ହୃଦୟ, ଫୁସଫୁସ ଓ ମନ ସୁସ୍ଥ ରହେ।',
      enBody: 'A brisk sunrise walk and simple pranayama improve heart health, lung capacity, and mental clarity.',
      asset: 'assets/body_parts/guide_2.png',
    ),
    (
      odTitle: '୭-୮ ଘଣ୍ଟା ନିୟମିତ ନିଦ୍ରା',
      enTitle: '7–8 Hours of Restful Sleep',
      odBody: 'ଭଲ ନିଦ୍ରା ରୋଗ ପ୍ରତିରୋଧକ ଶକ୍ତି ବଢ଼ାଏ ଓ ମାନସିକ ଚାପ କମାଏ।',
      enBody: 'Consistent deep sleep boosts immunity, repairs cells, and keeps blood pressure and mood balanced.',
      asset: 'assets/body_parts/guide_3.png',
    ),
  ];

  static const _defaultDiseases = [
    (
      odTitle: 'ମଧୁମେହ (Diabetes)',
      enTitle: 'Diabetes (ମଧୁମେହ)',
      tag: 'Metabolic',
      odCauses: 'ଅନିୟମିତ ଖାଦ୍ୟାଭ୍ୟାସ, ଅତ୍ୟଧିକ ମିଠା/ଚିନି ସେବନ, ବ୍ୟାୟାମର ଅଭାବ ଓ ବଂଶାନୁକ୍ରମିକ କାରଣ।',
      enCauses: 'Irregular diet, excess refined sugar, sedentary lifestyle, obesity, and family history.',
      odSymptoms: 'ବାରମ୍ବାର ପରିସ୍ରା ଲାଗିବା, ଅତ୍ୟଧିକ ଶୋଷ, ଥକାପଣ ଓ ଘା’ ଶୀଘ୍ର ନ ଶୁଖିବା।',
      enSymptoms: 'Frequent urination, excessive thirst, fatigue, blurred vision, and slow-healing cuts.',
      odPrevention: 'ଚିନି କମ କରନ୍ତୁ, ପ୍ରତିଦିନ ୩୦ ମିନିଟ୍ ଚାଲନ୍ତୁ ଏବଂ ନିୟମିତ ରକ୍ତ ଶର୍କରା ପରୀକ୍ଷା କରାନ୍ତୁ।',
      enPrevention: 'Cut refined sugar, walk 30 minutes daily, eat high-fiber meals, and monitor blood glucose.',
      imageUrl: null,
    ),
    (
      odTitle: 'ଉଚ୍ଚ ରକ୍ତଚାପ (High Blood Pressure)',
      enTitle: 'High Blood Pressure (ଉଚ୍ଚ ରକ୍ତଚାପ)',
      tag: 'Cardiovascular',
      odCauses: 'ଅତ୍ୟଧିକ ଲୁଣ ସେବନ, ମାନସିକ ଚାପ, ଓଜନ ବୃଦ୍ଧି, ଧୂମପାନ ଓ ନିଦ୍ରା ଅଭାବ।',
      enCauses: 'High sodium intake, chronic stress, excess weight, smoking, and poor sleep.',
      odSymptoms: 'ମୁଣ୍ଡବିନ୍ଧା, ମୁଣ୍ଡ ବୁଲାଇବା, ଛାତି ଧଡ଼ଧଡ଼ ହେବା ଓ ଅସ୍ଥିରତା।',
      enSymptoms: 'Morning headaches, dizziness, chest heaviness, or often silent without obvious symptoms.',
      odPrevention: 'କମ୍ ଲୁଣ ଖାଆନ୍ତୁ, ଯୋଗ କରନ୍ତୁ ଏବଂ ପ୍ରତି ମାସରେ ରକ୍ତଚାପ (BP) ମାପନ୍ତୁ।',
      enPrevention: 'Limit salt to under 5g/day, practice stress management, and check BP regularly.',
      imageUrl: null,
    ),
    (
      odTitle: 'ଜ୍ୱର ଓ ମ୍ୟାଲେରିଆ (Fever & Malaria)',
      enTitle: 'Fever & Malaria (ଜ୍ୱର ଓ ମ୍ୟାଲେରିଆ)',
      tag: 'Infectious',
      odCauses: 'ମଶା କାମୁଡ଼ିବା, ଦୂଷିତ ପାଣି ଓ ଋତୁ ପରିବର୍ତ୍ତନ ସମୟରେ ଭୂତାଣୁ/ଜୀବାଣୁ ସଂକ୍ରମଣ।',
      enCauses: 'Mosquito bites (Anopheles), stagnant water, contaminated drinking water, and seasonal infections.',
      odSymptoms: 'ଶୀତ ଲାଗି ଜ୍ୱର ଆସିବା, ଝାଳ ବୋହିବା, ଦେହ ହାତ ବିନ୍ଧା ଓ ଦୁର୍ବଳତା।',
      enSymptoms: 'High fever with chills, sweating, body aches, headache, and nausea.',
      odPrevention: 'ମଶାରୀ ଟାଣି ଶୁଅନ୍ତୁ, ଘର ଚାରିପାଖ ପରିଷ୍କାର ରଖନ୍ତୁ ଓ ଫୁଟା ପାଣି ପିଅନ୍ତୁ।',
      enPrevention: 'Sleep under mosquito nets, prevent stagnant water around home, and drink boiled/filtered water.',
      imageUrl: null,
    ),
    (
      odTitle: 'ଆଜମା / ଶ୍ୱାସରୋଗ (Asthma)',
      enTitle: 'Asthma (ଆଜମା / ଶ୍ୱାସରୋଗ)',
      tag: 'Respiratory',
      odCauses: 'ଧୂଳି, ଧୂଆଁ, ବାୟୁ ପ୍ରଦୂଷଣ, ଥଣ୍ଡା ପାଗ ଓ ଆଲର୍ଜି କାରଣରୁ ଶ୍ୱାସନଳୀ ସଙ୍କୁଚିତ ହେବା।',
      enCauses: 'Dust, smoke, air pollution, cold weather triggers, and allergic airway inflammation.',
      odSymptoms: 'ଶ୍ୱାସ ନେବାରେ କଷ୍ଟ, ଛାତିରେ ଘର୍ଘର ଶବ୍ଦ, ରାତିରେ କାଶ ଓ ଛାତି ଚାପି ହେବା।',
      enSymptoms: 'Shortness of breath, wheezing, chest tightness, and nighttime coughing.',
      odPrevention: 'ଧୂଳି-ଧୂଆଁରୁ ଦୂରେଇ ରୁହନ୍ତୁ, ମାସ୍କ ପିନ୍ଧନ୍ତୁ ଏବଂ ଡାକ୍ତରଙ୍କ ପରାମର୍ଶ ଅନୁଯାୟୀ ଇନହେଲର୍ ରଖନ୍ତୁ।',
      enPrevention: 'Avoid smoke/dust triggers, wear a mask outdoors, and follow prescribed inhaler therapy.',
      imageUrl: null,
    ),
  ];

  Future<void> _consultDoctor() async {
    setState(() => _busy = true);
    var whatsapp = const String.fromEnvironment('SUPPORT_WHATSAPP');
    var email = Env.supportEmail;
    try {
      final result = await ref
          .read(dioClientProvider)
          .dio
          .get('/engagement/support');
      final contacts = DioClient.unwrap(result) as Map<String, dynamic>;
      whatsapp = contacts['support.whatsapp'] as String? ?? whatsapp;
      email = contacts['support.email'] as String? ?? email;
    } catch (_) {}
    if (!mounted) return;
    setState(() => _busy = false);

    final clean = whatsapp.replaceAll(RegExp(r'[^0-9]'), '');
    final msg = Uri.encodeComponent(
      'ନମସ୍କାର ଆଦିତ୍ୟ ମିଡିଆ, ମୁଁ ଡାକ୍ତରୀ ପରାମର୍ଶ (Doctor Consultation) ପାଇଁ ଯୋଗାଯୋଗ କରୁଛି।',
    );
    try {
      if (clean.isNotEmpty &&
          await launchUrl(
            Uri.parse('https://wa.me/$clean?text=$msg'),
            mode: LaunchMode.externalApplication,
          )) {
        return;
      }
      if (await launchUrl(Uri(scheme: 'mailto', path: email))) return;
    } catch (_) {}
    if (mounted) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Medical Desk: $email')));
    }
  }

  void _showBodyPartDetails(
    BuildContext context,
    int idx, {
    required bool isOd,
    required bool isSubscribed,
  }) {
    final part = _defaultBodyParts[idx];
    final t = Theme.of(context).textTheme;
    showModalBottomSheet<void>(
      context: context,
      useRootNavigator: true,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (sheetCtx) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.78,
        minChildSize: 0.5,
        maxChildSize: 0.92,
        builder: (_, scrollCtrl) => ListView(
          controller: scrollCtrl,
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
          children: [
            Center(
              child: Container(
                width: 150,
                height: 150,
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(
                    color: AppColors.amber.withValues(alpha: 0.35),
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: AppColors.brown.withValues(alpha: 0.10),
                      blurRadius: 18,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                child: Image.asset(
                  part.asset,
                  fit: BoxFit.contain,
                  cacheWidth: 360,
                ),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              isOd
                  ? '${part.odName} (${part.enName})'
                  : '${part.enName} (${part.odName})',
              textAlign: TextAlign.center,
              style: t.headlineSmall?.copyWith(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 18),
            _detailBlock(
              t,
              icon: Icons.info_outline_rounded,
              color: const Color(0xFF0055B8),
              heading: isOd ? 'ମୁଖ୍ୟ କାର୍ଯ୍ୟ (Function)' : 'Key Function',
              body: isOd ? part.odFunction : part.enFunction,
            ),
            const SizedBox(height: 12),
            _detailBlock(
              t,
              icon: Icons.health_and_safety_outlined,
              color: AppColors.success,
              heading: isOd
                  ? 'ଯତ୍ନ ଓ ସୁରକ୍ଷା (Care & Prevention)'
                  : 'Care & Prevention Tips',
              body: isOd ? part.odCare : part.enCare,
            ),
            const SizedBox(height: 12),
            _detailBlock(
              t,
              icon: Icons.warning_amber_rounded,
              color: AppColors.crimson,
              heading: isOd
                  ? 'ସତର୍କତା ଲକ୍ଷଣ (When to See a Doctor)'
                  : 'Warning Signs',
              body: isOd ? part.odWarning : part.enWarning,
            ),
            const SizedBox(height: 20),
            DesignButton(
              isSubscribed
                  ? (isOd ? 'ଡାକ୍ତରଙ୍କ ସହ ପରାମର୍ଶ କରନ୍ତୁ' : 'Consult Doctor Now')
                  : (isOd ? 'ସଦସ୍ୟତା ନିଅନ୍ତୁ' : 'Subscribe for Doctor Consult'),
              icon: isSubscribed
                  ? Icons.support_agent_rounded
                  : Icons.workspace_premium_outlined,
              onPressed: () {
                Navigator.of(sheetCtx).pop();
                if (isSubscribed) {
                  _consultDoctor();
                } else {
                  context.push('/subscriptions');
                }
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _detailBlock(
    TextTheme t, {
    required IconData icon,
    required Color color,
    required String heading,
    required String body,
  }) => DesignCard(
    padding: const EdgeInsets.all(14),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(icon, size: 18, color: color),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                heading,
                style: t.titleSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: color,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        Text(body, style: t.bodySmall?.copyWith(height: 1.5)),
      ],
    ),
  );

  Widget _diseaseRow(
    TextTheme t, {
    required String label,
    required String text,
    required Color color,
  }) => Container(
    width: double.infinity,
    padding: const EdgeInsets.all(10),
    decoration: BoxDecoration(
      color: color.withValues(alpha: 0.06),
      borderRadius: BorderRadius.circular(10),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: t.labelSmall?.copyWith(
            color: color,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 3),
        Text(text, style: t.bodySmall?.copyWith(height: 1.4)),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authControllerProvider).user;
    final isSubscribed = user?.isSubscribed == true;
    final lang = ref.watch(languageProvider);
    final isOd = lang == 'od';
    final remote = ref.watch(_amaSariraProvider).asData?.value ?? const {};
    final t = Theme.of(context).textTheme;

    final adminDiseases = (remote['diseases'] as List?)
            ?.whereType<Map>()
            .map(
              (m) => (
                odTitle: (m['title'] as String?) ?? '',
                enTitle: (m['title'] as String?) ?? '',
                tag: 'Admin Guide',
                odCauses: (m['causes'] as String?) ?? '',
                enCauses: (m['causes'] as String?) ?? '',
                odSymptoms: '',
                enSymptoms: '',
                odPrevention: '',
                enPrevention: '',
                imageUrl: Env.mediaUrl(m['imageUrl'] as String?),
              ),
            )
            .where((d) => d.odTitle.isNotEmpty)
            .toList() ??
        const [];
    final diseases = [...adminDiseases, ..._defaultDiseases];

    final adminGuidelines = (remote['guidelines'] as List?)
            ?.whereType<Map>()
            .map(
              (m) => (
                odTitle: (m['title'] as String?) ?? '',
                enTitle: (m['title'] as String?) ?? '',
                odBody: (m['body'] as String?) ?? '',
                enBody: (m['body'] as String?) ?? '',
                asset: 'assets/body_parts/guide_0.png',
              ),
            )
            .where((g) => g.odTitle.isNotEmpty)
            .toList() ??
        const [];
    final guidelines = [...adminGuidelines, ..._defaultGuidelines];

    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: DesignHeader(
        isOd ? 'ଆମ ଶରୀର' : 'Our Health',
        subtitle: AppLanguage.text(context, 'Medical & Doctor Consultancy'),
      ),
      body: RefreshIndicator(
        onRefresh: () async => ref.invalidate(_amaSariraProvider),
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 112),
          children: [
            // 1. Clean Clinical Doctor Consultation Card (Hospital / Trusted Medical Style)
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: isDark ? AppColors.darkSurface : Colors.white,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: isDark
                      ? const Color(0xFF0F766E).withValues(alpha: 0.5)
                      : const Color(0xFF99F6E4),
                  width: 1.5,
                ),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF0F766E).withValues(alpha: 0.08),
                    blurRadius: 16,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 52,
                        height: 52,
                        decoration: BoxDecoration(
                          color: const Color(0xFFFEF2F2),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: const Color(0xFFFECACA),
                          ),
                        ),
                        child: const Icon(
                          Icons.local_hospital_rounded,
                          color: Color(0xFFDC2626),
                          size: 28,
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 3,
                              ),
                              decoration: BoxDecoration(
                                color: const Color(0xFF0F766E).withValues(
                                  alpha: 0.12,
                                ),
                                borderRadius: BorderRadius.circular(99),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.verified_rounded,
                                    size: 13,
                                    color: Color(0xFF0F766E),
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    isOd
                                        ? 'ଯାଞ୍ଚିତ ଡାକ୍ତର ପ୍ୟାନେଲ୍'
                                        : 'Verified Medical Desk',
                                    style: t.labelSmall?.copyWith(
                                      color: const Color(0xFF0F766E),
                                      fontWeight: FontWeight.w700,
                                      fontSize: 10.5,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              isOd
                                  ? 'ଡାକ୍ତରୀ ପରାମର୍ଶ'
                                  : 'Doctor Consultation',
                              style: t.titleMedium?.copyWith(
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              isSubscribed
                                  ? (isOd
                                      ? 'ସଦସ୍ୟତା ସକ୍ରିୟ ଅଛି — ସିଧାସଳଖ ଡାକ୍ତରଙ୍କ ସହ ପରାମର୍ଶ କରନ୍ତୁ'
                                      : 'Subscription active — consult our panel doctors directly')
                                  : (isOd
                                      ? 'ସିଧାସଳଖ ଡାକ୍ତରୀ ପରାମର୍ଶ ପାଇଁ ସଦସ୍ୟତା ନିଅନ୍ତୁ'
                                      : 'Subscribe to unlock direct doctor consultation'),
                              style: t.bodySmall?.copyWith(
                                color: AppColors.muted,
                                height: 1.35,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: const Color(0xFF0F766E),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 13),
                        shape: const StadiumBorder(),
                      ),
                      icon: Icon(
                        isSubscribed
                            ? Icons.medical_information_outlined
                            : Icons.workspace_premium_outlined,
                        size: 19,
                      ),
                      label: Text(
                        isSubscribed
                            ? (_busy
                                ? (isOd ? 'ଯୋଗାଯୋଗ ହେଉଛି…' : 'Connecting…')
                                : (isOd
                                    ? 'ଡାକ୍ତରଙ୍କ ସହ ପରାମର୍ଶ କରନ୍ତୁ'
                                    : 'Consult Doctor Now'))
                            : (isOd ? 'ସଦସ୍ୟତା ନିଅନ୍ତୁ' : 'Subscribe to Unlock'),
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      onPressed: isSubscribed
                          ? (_busy ? null : _consultDoctor)
                          : () => context.push('/subscriptions'),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),

            // Sub-module switcher
            DesignTabs(
              labels: isOd
                  ? const ['ଶରୀର ଅଙ୍ଗ', 'ସ୍ୱାସ୍ଥ୍ୟ ନିୟମ', 'ରୋଗ ଓ କାରଣ']
                  : const ['Body Parts', 'Guidelines', 'Diseases'],
              selected: _tab,
              onSelected: (i) => setState(() => _tab = i),
            ),
            const SizedBox(height: 16),

            // 2. Body Parts Guide (Original Medical Illustrations + Full Details)
            if (_tab == 0)
              GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2,
                  crossAxisSpacing: 12,
                  mainAxisSpacing: 12,
                  childAspectRatio: 0.84,
                ),
                itemCount: _defaultBodyParts.length,
                itemBuilder: (context, i) {
                  final part = _defaultBodyParts[i];
                  return DesignCard(
                    padding: const EdgeInsets.all(12),
                    onTap: () => _showBodyPartDetails(
                      context,
                      i,
                      isOd: isOd,
                      isSubscribed: isSubscribed,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: AppColors.outline.withValues(alpha: 0.7),
                              ),
                            ),
                            child: Image.asset(
                              part.asset,
                              fit: BoxFit.contain,
                              cacheWidth: 320,
                            ),
                          ),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          isOd ? part.odName : part.enName,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: t.titleSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          isOd ? part.odShort : part.enShort,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: t.bodySmall?.copyWith(
                            color: AppColors.muted,
                            height: 1.25,
                            fontSize: 11.5,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Row(
                          children: [
                            Text(
                              isOd ? 'ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ' : 'View Details',
                              style: t.labelSmall?.copyWith(
                                color: const Color(0xFF0055B8),
                                fontWeight: FontWeight.w700,
                                fontSize: 11,
                              ),
                            ),
                            const SizedBox(width: 2),
                            const Icon(
                              Icons.arrow_forward_rounded,
                              size: 13,
                              color: Color(0xFF0055B8),
                            ),
                          ],
                        ),
                      ],
                    ),
                  );
                },
              ),

            // 3. Health Guidelines & News (Visual Editorial Photo Cards)
            if (_tab == 1)
              Column(
                children: [
                  for (final item in guidelines) ...[
                    DesignCard(
                      padding: EdgeInsets.zero,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          ClipRRect(
                            borderRadius: const BorderRadius.vertical(
                              top: Radius.circular(18),
                            ),
                            child: AspectRatio(
                              aspectRatio: 16 / 9,
                              child: Image.asset(
                                item.asset,
                                fit: BoxFit.cover,
                                cacheWidth: 720,
                              ),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(14),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    const Icon(
                                      Icons.health_and_safety_outlined,
                                      size: 16,
                                      color: Color(0xFF0F766E),
                                    ),
                                    const SizedBox(width: 6),
                                    Text(
                                      isOd ? 'ସ୍ୱାସ୍ଥ୍ୟ ନିୟମ' : 'Health Guideline',
                                      style: t.labelSmall?.copyWith(
                                        color: const Color(0xFF0F766E),
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  isOd ? item.odTitle : item.enTitle,
                                  style: t.titleSmall?.copyWith(
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  isOd ? item.odBody : item.enBody,
                                  style: t.bodySmall?.copyWith(
                                    color: AppColors.muted,
                                    height: 1.45,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                  ],
                ],
              ),

            // 4. Disease & Causes Library ("Rogo" — Structured Clinical Cards)
            if (_tab == 2)
              Column(
                children: [
                  for (final d in diseases) ...[
                    DesignCard(
                      padding: EdgeInsets.zero,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          if (d.imageUrl != null)
                            ClipRRect(
                              borderRadius: const BorderRadius.vertical(
                                top: Radius.circular(18),
                              ),
                              child: AspectRatio(
                                aspectRatio: 16 / 9,
                                child: CachedNetworkImage(
                                  imageUrl: d.imageUrl!,
                                  fit: BoxFit.cover,
                                ),
                              ),
                            ),
                          Padding(
                            padding: const EdgeInsets.all(16),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 3,
                                      ),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFFFEF2F2),
                                        borderRadius: BorderRadius.circular(99),
                                        border: Border.all(
                                          color: const Color(0xFFFECACA),
                                        ),
                                      ),
                                      child: Text(
                                        d.tag,
                                        style: t.labelSmall?.copyWith(
                                          color: const Color(0xFFDC2626),
                                          fontWeight: FontWeight.w700,
                                          fontSize: 10.5,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  isOd ? d.odTitle : d.enTitle,
                                  style: t.titleMedium?.copyWith(
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                const SizedBox(height: 10),
                                _diseaseRow(
                                  t,
                                  label: isOd ? 'କାରଣ (Causes)' : 'Causes',
                                  text: isOd ? d.odCauses : d.enCauses,
                                  color: const Color(0xFFB45309),
                                ),
                                if ((isOd ? d.odSymptoms : d.enSymptoms)
                                    .isNotEmpty) ...[
                                  const SizedBox(height: 8),
                                  _diseaseRow(
                                    t,
                                    label: isOd
                                        ? 'ଲକ୍ଷଣ (Symptoms)'
                                        : 'Symptoms',
                                    text: isOd ? d.odSymptoms : d.enSymptoms,
                                    color: const Color(0xFFDC2626),
                                  ),
                                ],
                                if ((isOd ? d.odPrevention : d.enPrevention)
                                    .isNotEmpty) ...[
                                  const SizedBox(height: 8),
                                  _diseaseRow(
                                    t,
                                    label: isOd
                                        ? 'ପ୍ରତିକାର (Prevention)'
                                        : 'Prevention',
                                    text: isOd
                                        ? d.odPrevention
                                        : d.enPrevention,
                                    color: const Color(0xFF0F766E),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                  ],
                ],
              ),
          ],
        ),
      ),
    );
  }
}
