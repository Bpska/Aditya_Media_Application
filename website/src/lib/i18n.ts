export type SiteLang = 'en' | 'od' | 'hi';

export function normalizeLang(raw?: string | null): SiteLang {
  if (raw === 'od' || raw === 'hi' || raw === 'en') return raw;
  return 'en';
}

const DICT: Record<string, { od: string; hi: string }> = {
  'Home': { od: 'ମୁଖ୍ୟ ପୃଷ୍ଠା', hi: 'होम' },
  'Services': { od: 'ସେବା', hi: 'सेवाएँ' },
  'Video Gallery': { od: 'ଭିଡିଓ ଗ୍ୟାଲେରୀ', hi: 'वीडियो गैलरी' },
  'Blog': { od: 'ବ୍ଲଗ୍', hi: 'ब्लॉग' },
  'About & App': { od: 'ଆମ ବିଷୟରେ ଓ ଆପ୍', hi: 'हमारे बारे में और ऐप' },
  'Terms': { od: 'ନିୟମ ଓ ସର୍ତ୍ତାବଳୀ', hi: 'नियम और शर्तें' },
  'Android App': { od: 'ଆଣ୍ଡ୍ରଏଡ୍ ଆପ୍', hi: 'एंड्रॉइड ऐप' },
  'Get Android App': { od: 'ଆଣ୍ଡ୍ରଏଡ୍ ଆପ୍ ଡାଉନଲୋଡ୍', hi: 'एंड्रॉइड ऐप डाउनलोड करें' },
  'Bhubaneswar, Odisha': { od: 'ଭୁବନେଶ୍ୱର, ଓଡ଼ିଶା', hi: 'भुवनेश्वर, ओडिशा' },
  'Language:': { od: 'ଭାଷା:', hi: 'भाषा:' },
  'Explore': { od: 'ଅନ୍ୱେଷଣ କରନ୍ତୁ', hi: 'एक्सप्लोर करें' },
  'App Services & Legal': { od: 'ଆପ୍ ସେବା ଓ ଆଇନଗତ', hi: 'ऐप सेवाएँ और कानूनी' },
  'Newsroom & Contact': { od: 'ନ୍ୟୁଜରୁମ୍ ଓ ଯୋଗାଯୋଗ', hi: 'न्यूज़रूम और संपर्क' },
  'DPDP Act 2023 Compliant Platform': { od: 'DPDP ଆଇନ ୨୦୨୩ ଅନୁପାଳିତ ପ୍ଲାଟଫର୍ମ', hi: 'DPDP अधिनियम 2023 अनुपालित प्लेटफ़ॉर्म' },
  'Download the Aditya Media Android App': { od: 'ଆଦିତ୍ୟ ମିଡିଆ ଆଣ୍ଡ୍ରଏଡ୍ ଆପ୍ ଡାଉନଲୋଡ୍ କରନ୍ତୁ', hi: 'आदित्य मीडिया एंड्रॉइड ऐप डाउनलोड करें' },
  'HeroTitle': {
    od: 'ଅଭିନୟ ଅଡିସନ୍, କଲ୍ୟାଣ ବୀମା ଏବଂ ଓଡ଼ିଶା ମିଡିଆ',
    hi: 'अभिनय ऑडिशन, कल्याण बीमा और ओडिशा मीडिया',
  },
  'HeroSubtitle': {
    od: 'ଯାଞ୍ଚିତ ଚଳଚ୍ଚିତ୍ର ଓ ମଞ୍ଚ ଅଡିସନ୍ ପାଇଁ ଆବେଦନ କରନ୍ତୁ, ₹୧୦,୦୦,୦୦୦ ପର୍ଯ୍ୟନ୍ତ ଯାତ୍ରା କଲ୍ୟାଣ ବୀମା ସହିତ ପରିବାରକୁ ସୁରକ୍ଷିତ ରଖନ୍ତୁ ଏବଂ ଆଦିତ୍ୟ ଏଣ୍ଟରଟେନମେଣ୍ଟ ଭିଡିଓ ଦେଖନ୍ତୁ।',
    hi: 'सत्यापित फ़िल्म और मंच ऑडिशन के लिए आवेदन करें, ₹10,00,000 तक के यात्रा कल्याण बीमा से परिवार को सुरक्षित रखें और आदित्य एंटरटेनमेंट के वीडियो देखें।',
  },
  'Jatra Kalyan Bima Insurance': { od: 'ଯାତ୍ରା କଲ୍ୟାଣ ବୀମା', hi: 'यात्रा कल्याण बीमा' },
  'Video Gallery & Jatra Shorts': { od: 'ଭିଡିଓ ଗ୍ୟାଲେରୀ ଓ ଯାତ୍ରା ସର୍ଟସ୍', hi: 'वीडियो गैलरी और यात्रा शॉर्ट्स' },
  'Watch All Videos': { od: 'ସବୁ ଭିଡିଓ ଦେଖନ୍ତୁ', hi: 'सभी वीडियो देखें' },
  'Upcoming Jatra Events': { od: 'ଆଗାମୀ ଯାତ୍ରା କାର୍ଯ୍ୟକ୍ରମ', hi: 'आगामी यात्रा कार्यक्रम' },
  'Latest News': { od: 'ସର୍ବଶେଷ ଖବର', hi: 'ताज़ा खबरें' },
  'Popular on Aditya Entertainment': { od: 'ଆଦିତ୍ୟ ଏଣ୍ଟରଟେନମେଣ୍ଟରେ ଲୋକପ୍ରିୟ', hi: 'आदित्य एंटरटेनमेंट पर लोकप्रिय' },
  'Aditya Media in Your Pocket': { od: 'ଆପଣଙ୍କ ପକେଟରେ ଆଦିତ୍ୟ ମିଡିଆ', hi: 'आपकी जेब में आदित्य मीडिया' },
  'Download Android App': { od: 'ଆଣ୍ଡ୍ରଏଡ୍ ଆପ୍ ଡାଉନଲୋଡ୍ କରନ୍ତୁ', hi: 'एंड्रॉइड ऐप डाउनलोड करें' },
  'All Platform Services': { od: 'ସମସ୍ତ ପ୍ଲାଟଫର୍ମ ସେବା', hi: 'सभी प्लेटफ़ॉर्म सेवाएँ' },
  'Aditya Media Ecosystem': { od: 'ଆଦିତ୍ୟ ମିଡିଆ ଇକୋସିଷ୍ଟମ୍', hi: 'आदित्य मीडिया इकोसिस्टम' },
  'Use in Android App': { od: 'ଆଣ୍ଡ୍ରଏଡ୍ ଆପ୍‌ରେ ବ୍ୟବହାର କରନ୍ତୁ', hi: 'एंड्रॉइड ऐप में उपयोग करें' },
  'Privacy Policy': { od: 'ଗୋପନୀୟତା ନୀତି', hi: 'गोपनीयता नीति' },
  'Terms & Conditions': { od: 'ନିୟମ ଓ ସର୍ତ୍ତାବଳୀ', hi: 'नियम और शर्तें' },
  'Insurance ka Super Market': { od: 'ବୀମାର ସୁପର ମାର୍କେଟ୍', hi: 'बीमा का सुपर मार्केट' },
  'Get It Now': { od: 'ବର୍ତ୍ତମାନ ପାଆନ୍ତୁ', hi: 'अभी प्राप्त करें' },
  'Back to Home': { od: 'ମୁଖ୍ୟ ପୃଷ୍ଠାକୁ ଫେରନ୍ତୁ', hi: 'होम पर वापस जाएँ' },
};

export function tSite(lang: SiteLang, key: string, fallback?: string): string {
  if (lang === 'en') return fallback ?? key;
  const entry = DICT[key];
  if (!entry) return fallback ?? key;
  return lang === 'od' ? entry.od : entry.hi;
}
