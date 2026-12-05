// Kavach product spec: the single source of truth shared by the server (prompt, schema, validation)
// and the browser (labels, instant scan, practice quiz). Change behaviour here, not in code.

export const SPEC = {
  version: '2.1.0',

  languages: {
    en: { name: 'English', prompt: 'English', tts: 'en-IN' },
    hi: { name: 'हिन्दी', prompt: 'Hindi (हिन्दी, Devanagari script)', tts: 'hi-IN' },
    mr: { name: 'मराठी', prompt: 'Marathi (मराठी, Devanagari script)', tts: 'mr-IN' },
  },
  defaultLanguage: 'en',

  limits: {
    maxTextChars: 8000,
    maxFiles: 6,
    maxUploadBytes: 15 * 1024 * 1024, // total across files; stays under Gemini's ~20MB inline request limit
    maxRedFlags: 4,
    maxNextSteps: 5,
    maxIdentifiers: 10,
  },

  allowedMime: [
    'image/png', 'image/jpeg', 'image/webp', 'image/heic', 'image/heif',
    'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/aac',
    'audio/flac', 'audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/webm', 'audio/amr',
  ],

  helplines: {
    cyberCrime: '1930',
    reportPortal: 'https://cybercrime.gov.in',
    chakshu: 'https://sancharsaathi.gov.in',
  },

  verdicts: {
    SAFE: { icon: '✅', label: { en: 'Looks Safe', hi: 'सुरक्षित लगता है', mr: 'सुरक्षित वाटते' } },
    SUSPICIOUS: { icon: '⚠️', label: { en: 'Suspicious', hi: 'संदिग्ध', mr: 'संशयास्पद' } },
    SCAM: { icon: '🚫', label: { en: 'Scam', hi: 'धोखा (स्कैम)', mr: 'फसवणूक (स्कॅम)' } },
  },
  fallbackVerdict: 'SUSPICIOUS',

  // What in the message is wrong (evidence-level)
  redFlagCategories: {
    URGENCY: {
      icon: '⏰',
      label: { en: 'Rushing you', hi: 'जल्दबाज़ी का दबाव', mr: 'घाईचा दबाव' },
      hint: {
        en: "Scammers rush you so you don't stop to think.",
        hi: 'ठग जल्दबाज़ी कराते हैं ताकि आप सोच न सकें।',
        mr: 'फसवणारे घाई करायला लावतात म्हणजे तुम्ही विचार करू नये.',
      },
    },
    IMPERSONATION: {
      icon: '🎭',
      label: { en: 'Pretending to be official', hi: 'अधिकारी/कंपनी होने का दिखावा', mr: 'अधिकारी/कंपनी असल्याचे भासवणे' },
      hint: {
        en: 'Anyone can copy a bank or police name. Verify on the official number yourself.',
        hi: 'कोई भी बैंक या पुलिस का नाम इस्तेमाल कर सकता है। आधिकारिक नंबर पर खुद पुष्टि करें।',
        mr: 'कोणीही बँक किंवा पोलिसांचे नाव वापरू शकतो. अधिकृत नंबरवर स्वतः खात्री करा.',
      },
    },
    SUSPICIOUS_LINK: {
      icon: '🔗',
      label: { en: 'Link or app to open', hi: 'खोलने के लिए लिंक या ऐप', mr: 'उघडण्यासाठी लिंक किंवा ॲप' },
      hint: {
        en: 'Links and APK files in messages can steal your money. Open the official app or website yourself.',
        hi: 'संदेश में आए लिंक और APK फ़ाइलें पैसे चुरा सकती हैं। आधिकारिक ऐप या वेबसाइट खुद खोलें।',
        mr: 'संदेशातील लिंक आणि APK फाइल्स पैसे चोरू शकतात. अधिकृत ॲप किंवा वेबसाइट स्वतः उघडा.',
      },
    },
    PAYMENT_REQUEST: {
      icon: '💸',
      label: { en: 'Asking for money', hi: 'पैसे की माँग', mr: 'पैशांची मागणी' },
      hint: {
        en: 'Real jobs, prizes and officials never ask you to pay first.',
        hi: 'असली नौकरी, इनाम या अधिकारी कभी पहले पैसे नहीं माँगते।',
        mr: 'खरी नोकरी, बक्षीस किंवा अधिकारी कधीही आधी पैसे मागत नाहीत.',
      },
    },
    PERSONAL_INFO_REQUEST: {
      icon: '🔑',
      label: { en: 'Asking for OTP / PIN / details', hi: 'OTP / PIN / जानकारी की माँग', mr: 'OTP / PIN / माहितीची मागणी' },
      hint: {
        en: 'Never share OTP, PIN, CVV or passwords with anyone – not even "bank staff".',
        hi: 'OTP, PIN, CVV या पासवर्ड किसी को न बताएँ – "बैंक कर्मचारी" को भी नहीं।',
        mr: 'OTP, PIN, CVV किंवा पासवर्ड कोणालाही सांगू नका – "बँक कर्मचाऱ्यालाही" नाही.',
      },
    },
    THREAT: {
      icon: '😨',
      label: { en: 'Threat or scare', hi: 'धमकी या डर', mr: 'धमकी किंवा भीती' },
      hint: {
        en: 'Threats of blocking, arrest or disconnection are used to scare you into acting.',
        hi: 'खाता बंद, गिरफ़्तारी या कनेक्शन कटने की धमकी डराने के लिए दी जाती है।',
        mr: 'खाते बंद, अटक किंवा कनेक्शन तोडण्याची धमकी घाबरवण्यासाठी दिली जाते.',
      },
    },
    TOO_GOOD_TO_BE_TRUE: {
      icon: '🎁',
      label: { en: 'Too good to be true', hi: 'ज़रूरत से ज़्यादा अच्छा ऑफ़र', mr: 'खरे वाटणार नाही इतकी चांगली ऑफर' },
      hint: {
        en: 'Easy money, prizes and guaranteed returns are bait.',
        hi: 'आसान कमाई, इनाम और पक्का मुनाफ़ा – ये चारा है।',
        mr: 'सोपी कमाई, बक्षीस आणि खात्रीशीर परतावा – हे आमिष आहे.',
      },
    },
    SPOOFED_SENDER: {
      icon: '📵',
      label: { en: 'Unknown or fake sender', hi: 'अनजान या नकली भेजने वाला', mr: 'अनोळखी किंवा बनावट पाठवणारा' },
      hint: {
        en: 'Banks send SMS from official sender IDs, not personal mobile numbers.',
        hi: 'बैंक आधिकारिक सेंडर ID से SMS भेजते हैं, निजी मोबाइल नंबर से नहीं।',
        mr: 'बँका अधिकृत सेंडर ID वरून SMS पाठवतात, खाजगी मोबाइल नंबरवरून नाही.',
      },
    },
    OTHER: {
      icon: '⚠️',
      label: { en: 'Other warning sign', hi: 'अन्य चेतावनी', mr: 'इतर इशारा' },
      hint: {
        en: 'Something here does not look right. Verify before you act.',
        hi: 'यहाँ कुछ ठीक नहीं लगता। कुछ करने से पहले पुष्टि करें।',
        mr: 'इथे काहीतरी बरोबर वाटत नाही. काहीही करण्यापूर्वी खात्री करा.',
      },
    },
  },
  fallbackCategory: 'OTHER',

  // Where the scam reached the victim (used in the complaint)
  platforms: {
    SMS: { label: { en: 'SMS', hi: 'SMS', mr: 'SMS' } },
    WHATSAPP: { label: { en: 'WhatsApp', hi: 'WhatsApp', mr: 'WhatsApp' } },
    CALL: { label: { en: 'Phone / video call', hi: 'फ़ोन / वीडियो कॉल', mr: 'फोन / व्हिडिओ कॉल' } },
    TELEGRAM: { label: { en: 'Telegram', hi: 'Telegram', mr: 'Telegram' } },
    EMAIL: { label: { en: 'Email', hi: 'ईमेल', mr: 'ईमेल' } },
    SOCIAL_MEDIA: { label: { en: 'Social media (Facebook / Instagram etc.)', hi: 'सोशल मीडिया (Facebook / Instagram आदि)', mr: 'सोशल मीडिया (Facebook / Instagram इ.)' } },
    WEBSITE: { label: { en: 'Website / app', hi: 'वेबसाइट / ऐप', mr: 'वेबसाइट / ॅप' } },
    UPI_APP: { label: { en: 'UPI payment request', hi: 'UPI पेमेंट रिक्वेस्ट', mr: 'UPI पेमेंट विनंती' } },
    OTHER: { label: { en: 'Other', hi: 'अन्य', mr: 'इतर' } },
  },
  fallbackPlatform: 'OTHER',

  // Identifiers pulled out of the evidence for the complaint (also extracted by regex as a safety net)
  incidentFields: {
    phone_numbers: { icon: '📞', label: { en: 'Fraudster phone number(s)', hi: 'ठग का फ़ोन नंबर', mr: 'फसवणाऱ्याचा फोन नंबर' } },
    upi_ids: { icon: '💳', label: { en: 'UPI ID(s)', hi: 'UPI ID', mr: 'UPI ID' } },
    bank_accounts: { icon: '🏦', label: { en: 'Bank account(s)', hi: 'बैंक खाता', mr: 'बँक खाते' } },
    urls: { icon: '🔗', label: { en: 'Website / link(s)', hi: 'वेबसाइट / लिंक', mr: 'वेबसाइट / लिंक' } },
    emails: { icon: '✉️', label: { en: 'Email address(es)', hi: 'ईमेल पता', mr: 'ईमेल पत्ता' } },
    amounts: { icon: '💸', label: { en: 'Amount demanded / mentioned', hi: 'माँगी गई रकम', mr: 'मागितलेली रक्कम' } },
  },

  // Where to report. `when` is a named condition evaluated in rules.js (reportPlan).
  reportChannels: {
    CALL_1930: {
      icon: '📞', when: 'moneyLost', href: 'tel:1930',
      label: { en: 'Call 1930 now – National Cyber Crime Helpline', hi: 'अभी 1930 पर कॉल करें – राष्ट्रीय साइबर अपराध हेल्पलाइन', mr: 'आत्ताच 1930 वर कॉल करा – राष्ट्रीय सायबर गुन्हे हेल्पलाइन' },
      hint: { en: 'Fastest way to freeze the money. Read out the complaint below.', hi: 'पैसा रुकवाने का सबसे तेज़ तरीका। नीचे की शिकायत पढ़कर सुनाएँ।', mr: 'पैसे थांबवण्याचा सर्वात जलद मार्ग. खालील तक्रार वाचून दाखवा.' },
    },
    BANK: {
      icon: '🏦', when: 'moneyLost',
      label: { en: 'Call your bank', hi: 'अपने बैंक को कॉल करें', mr: 'तुमच्या बँकेला कॉल करा' },
      hint: { en: 'Use the number on your card or passbook. Ask them to block your account/UPI and raise a fraud dispute with the transaction ID.', hi: 'कार्ड या पासबुक वाला नंबर इस्तेमाल करें। खाता/UPI ब्लॉक करवाएँ और ट्रांज़ैक्शन ID के साथ फ्रॉड शिकायत दर्ज कराएँ।', mr: 'कार्ड किंवा पासबुकवरील नंबर वापरा. खाते/UPI ब्लॉक करा आणि व्यवहार ID सह फसवणुकीची तक्रार नोंदवा.' },
    },
    CYBERCRIME_PORTAL: {
      icon: '🛡️', when: 'always', href: 'https://cybercrime.gov.in', copy: true,
      label: { en: 'File complaint on cybercrime.gov.in', hi: 'cybercrime.gov.in पर शिकायत दर्ज करें', mr: 'cybercrime.gov.in वर तक्रार नोंदवा' },
      hint: { en: 'We copy the complaint for you. On the portal choose "Report Cyber Crime", log in with your mobile number, and paste it in the incident details. Upload the same screenshots.', hi: 'शिकायत कॉपी हो जाएगी। पोर्टल पर "Report Cyber Crime" चुनें, मोबाइल नंबर से लॉगिन करें और घटना विवरण में पेस्ट करें। वही स्क्रीनशॉट अपलोड करें।', mr: 'तक्रार कॉपी होईल. पोर्टलवर "Report Cyber Crime" निवडा, मोबाइल नंबरने लॉगिन करा आणि घटनेच्या तपशीलात पेस्ट करा. तेच स्क्रीनशॉट अपलोड करा.' },
    },
    CHAKSHU: {
      icon: '📵', when: 'hasPhone', href: 'https://sancharsaathi.gov.in', copy: true,
      label: { en: 'Report the number on Chakshu (Sanchar Saathi)', hi: 'चक्षु (संचार साथी) पर नंबर की शिकायत करें', mr: 'चक्षू (संचार साथी) वर नंबरची तक्रार करा' },
      hint: { en: 'Get the fraud number blocked across telecom operators. Open "Chakshu" and report the call/SMS/WhatsApp.', hi: 'ठग का नंबर सभी टेलीकॉम कंपनियों में ब्लॉक करवाएँ। "Chakshu" खोलकर कॉल/SMS/WhatsApp की शिकायत करें।', mr: 'फसवणाऱ्याचा नंबर सर्व टेलिकॉम कंपन्यांमध्ये ब्लॉक करा. "Chakshu" उघडून कॉल/SMS/WhatsApp ची तक्रार करा.' },
    },
    CERT_IN: {
      icon: '🌐', when: 'hasUrl', email: 'incident@cert-in.org.in',
      label: { en: 'Report the fake website to CERT-In', hi: 'नकली वेबसाइट की शिकायत CERT-In को करें', mr: 'बनावट वेबसाइटची तक्रार CERT-In ला करा' },
      hint: { en: 'Opens a ready email to the Government of India cyber security team with the link and details.', hi: 'भारत सरकार की साइबर सुरक्षा टीम को लिंक और विवरण के साथ तैयार ईमेल खुलेगा।', mr: 'भारत सरकारच्या सायबर सुरक्षा टीमला लिंक आणि तपशीलांसह तयार ईमेल उघडेल.' },
    },
  },

  // How the scammer manipulates you (psychology-level). Teaching the trick protects against every variant.
  tactics: {
    FEAR: {
      icon: '😨',
      label: { en: 'Fear', hi: 'डर', mr: 'भीती' },
      lesson: {
        en: 'They scare you so you panic. Pause – real officials give you time.',
        hi: 'वे डराते हैं ताकि आप घबरा जाएँ। रुकें – असली अधिकारी समय देते हैं।',
        mr: 'ते घाबरवतात म्हणजे तुम्ही गोंधळून जावे. थांबा – खरे अधिकारी वेळ देतात.',
      },
    },
    URGENCY: {
      icon: '⏰',
      label: { en: 'Hurry', hi: 'जल्दबाज़ी', mr: 'घाई' },
      lesson: {
        en: 'They rush you so you can\'t think. Anything that "must be done now" can wait 10 minutes.',
        hi: 'वे जल्दी कराते हैं ताकि आप सोच न सकें। "अभी करो" वाली बात 10 मिनट रुक सकती है।',
        mr: 'ते घाई करतात म्हणजे तुम्ही विचार करू नये. "आत्ताच करा" असे काहीही 10 मिनिटे थांबू शकते.',
      },
    },
    GREED: {
      icon: '🤑',
      label: { en: 'Greed', hi: 'लालच', mr: 'लोभ' },
      lesson: {
        en: 'They promise easy money. If it sounds too good to be true, it is.',
        hi: 'वे आसान पैसे का लालच देते हैं। जो बहुत अच्छा लगे, वह अक्सर धोखा होता है।',
        mr: 'ते सोप्या पैशांचे आमिष दाखवतात. जे खूपच चांगले वाटते, ते बहुधा फसवणूक असते.',
      },
    },
    AUTHORITY: {
      icon: '👮',
      label: { en: 'Fake authority', hi: 'नकली अधिकारी', mr: 'बनावट अधिकारी' },
      lesson: {
        en: 'They pretend to be police, bank or government. Hang up and call the official number yourself.',
        hi: 'वे पुलिस, बैंक या सरकार बनकर बात करते हैं। फ़ोन काटें और आधिकारिक नंबर पर खुद कॉल करें।',
        mr: 'ते पोलीस, बँक किंवा सरकार असल्याचे भासवतात. फोन ठेवा आणि अधिकृत नंबरवर स्वतः कॉल करा.',
      },
    },
    SECRECY: {
      icon: '🤫',
      label: { en: 'Secrecy', hi: 'गोपनीयता', mr: 'गुप्तता' },
      lesson: {
        en: '"Don\'t tell anyone" is a big warning. Always tell a family member.',
        hi: '"किसी को मत बताना" बड़ा खतरे का संकेत है। परिवार में किसी को ज़रूर बताएँ।',
        mr: '"कोणालाही सांगू नका" हा मोठा धोक्याचा इशारा आहे. घरातील कोणालातरी नक्की सांगा.',
      },
    },
    TRUST: {
      icon: '🤝',
      label: { en: 'Fake friendliness', hi: 'नकली अपनापन', mr: 'खोटी आपुलकी' },
      lesson: {
        en: 'They act like family, a friend or a helpful company. Call back on a number you already know.',
        hi: 'वे परिवार, दोस्त या मददगार कंपनी बनकर बात करते हैं। पहले से पता नंबर पर वापस कॉल करें।',
        mr: 'ते नातेवाईक, मित्र किंवा मदत करणारी कंपनी असल्याचे भासवतात. आधीपासून माहीत असलेल्या नंबरवर परत कॉल करा.',
      },
    },
  },

  // Instant, offline signals (regex). Lightweight first line of defence; Gemini makes the final call.
  signals: [
    { id: 'link', category: 'SUSPICIOUS_LINK', weight: 3, pattern: String.raw`https?:\/\/\S+|\b(?:bit\.ly|tinyurl\.com|t\.me|wa\.me|cutt\.ly|is\.gd|rb\.gy)\/\S+` },
    { id: 'remote_app', category: 'SUSPICIOUS_LINK', weight: 4, pattern: String.raw`\b\S+\.apk\b|\b(?:anydesk|teamviewer|quick ?support|rustdesk)\b` },
    { id: 'secret_info', category: 'PERSONAL_INFO_REQUEST', weight: 2, pattern: String.raw`\b(?:otp|upi pin|pin|cvv|kyc|aadhaa?r|pan card|password)\b|ओटीपी|केवाईसी|पासवर्ड` },
    { id: 'payment', category: 'PAYMENT_REQUEST', weight: 2, pattern: String.raw`₹\s?\d[\d,]*|\b(?:rs\.?|inr)\s?\d[\d,]*|\b(?:registration|processing|security|clearance) (?:fee|charges?|amount)\b|\bcollect request\b|\b(?:transfer|bhej|pay) (?:karo|kar do|do|now|the|funds?)\b|पैसे भेज|पैसे पाठव|भुगतान करें` },
    { id: 'urgency', category: 'URGENCY', weight: 2, tactic: 'URGENCY', pattern: String.raw`\b(?:urgent(?:ly)?|immediately|right now|tonight|today itself|within \d+ ?(?:hours?|hrs?|minutes?|mins?)|last chance|expir(?:e|es|ed|ing)|limited (?:seats|time)|turant|abhi)\b|तुरंत|फ़ौरन|आज ही|लगेच|ताबडतोब|त्वरित` },
    { id: 'threat', category: 'THREAT', weight: 2, tactic: 'FEAR', pattern: String.raw`\b(?:block(?:ed)?|suspend(?:ed)?|disconnect(?:ed|ion)?|arrest(?:ed)?|warrant|fir|legal action|penalty|seized|band ho)\b|बंद हो|गिरफ़्तार|गिरफ्तार|अटक|कारवाई|कार्रवाई` },
    { id: 'authority', category: 'IMPERSONATION', weight: 1, tactic: 'AUTHORITY', pattern: String.raw`\b(?:cbi|police|cyber ?crime|customs|trai|rbi|income tax|narcotics|fedex|dhl|electricity (?:board|officer|department)|bank manager|customer care|hr)\b|पुलिस|पोलीस|बिजली विभाग` },
    { id: 'greed', category: 'TOO_GOOD_TO_BE_TRUE', weight: 2, tactic: 'GREED', pattern: String.raw`\b(?:lottery|lucky draw|you (?:have )?won|winner|prize|jackpot|cashback|guaranteed (?:returns?|profit)|double your|work from home|part[- ]time job|earn (?:rs\.?|₹)?\s?\d)|लॉटरी|इनाम|बक्षीस` },
    { id: 'secrecy', category: 'OTHER', weight: 3, tactic: 'SECRECY', pattern: String.raw`\b(?:do not|don'?t) tell (?:anyone|family|anybody)|\bkeep (?:it|this) (?:secret|confidential)|kisi ko mat|किसी को मत|कोणालाही सांगू नका` },
    // Negative weights: signs typical of registered business SMS. They lower the score but can be faked.
    { id: 'opt_out', category: 'OTHER', weight: -2, pattern: String.raw`\bunsub\w*|\bopt[- ]?out\b|\b(?:reply|sms|send) stop\b` },
    { id: 'toll_free', category: 'OTHER', weight: -1, pattern: String.raw`\btoll[- ]?free\b|\b1800[\s-]?\d{2,3}[\s-]?\d{3,4}\b` },
  ],
  // Score thresholds for the offline quick check
  riskLevels: { MEDIUM: 3, HIGH: 6 },

  // Domain knowledge injected into the Gemini prompt
  knowledge: [
    '"Digital arrest": callers posing as CBI/police/ED/customs/TRAI/courier (FedEx) officials, threatening arrest, demanding a video call or money transfer. Real agencies NEVER arrest over video call or ask for money.',
    'Fake KYC / account-block SMS from "banks", SIM/Aadhaar/PAN update links, electricity disconnection threats.',
    'UPI collect requests or QR codes sent "to receive money" (you never need to enter a PIN to RECEIVE money).',
    'Fake job / part-time task / YouTube-like / Telegram investment offers, work-from-home with a registration fee.',
    'Lottery, KBC prize, refund, cashback, loan app, sextortion, OTP sharing, remote-access apps (AnyDesk, TeamViewer), fake customer-care numbers.',
    'Look-alike domains, URL shorteners, APK files, unknown numbers claiming to be relatives in trouble.',
    'Fake traffic e-challan / RTO / FASTag / electricity-bill / gas-connection messages with APK files or links.',
    '"Sent money to your UPI by mistake, please return" requests, fake payment-success screenshots, OLX/marketplace buyers posing as army officers.',
    'Stock-market / IPO / crypto "investment tips" WhatsApp or Telegram groups promising guaranteed returns.',
    'AI voice-cloned calls from a "son/daughter/relative" in an accident or police case asking for urgent money.',
    'Fake government scheme or subsidy offers (PM Kisan, free laptop, ration card, pension update), fake scholarship or exam-result links.',
    '"Recovery agents" who promise to get back lost money for a fee (a second scam on victims).',
  ],

  // Signs of a genuine message, injected into the Gemini prompt to avoid false alarms
  genuineSigns: [
    'Sent from a registered DLT sender header (e.g. "VM-HDFCBK", "TM-DHLEXP-S"; the -S/-T/-P/-G suffix means Service/Transactional/Promotional/Government) rather than a 10-digit mobile number. Headers can rarely be misused, so combine this with the other signs.',
    'Every link points to the brand\'s own registrable domain: judge by the last two labels before the path (kyc.express.india.dhl.com is dhl.com = genuine; dhl.com.kyc-verify.in is kyc-verify.in = fake).',
    'Unsubscribe / opt-out text ("UNSUB to 53456", short opt-out link) is required by TRAI on commercial SMS and often uses the SMS vendor\'s short domain. It is not a red flag by itself.',
    'Purely informational: tells you what will happen or how to get help (official 1800 toll-free number, landline), without asking you to pay, share OTP/PIN/card/bank details, install an app, or act within a deadline under threat.',
    'Matches a real, normal process: courier/customs KYC for an import shipment (DHL, FedEx, Blue Dart do ask importers in India for KYC via their own website), bank OTPs the user requested, delivery updates, bill reminders without threats.',
  ],

  // Shown when the AI cannot be reached and the quick check found risk
  offlineSteps: {
    en: ['Do not pay, click links or share OTP/PIN.', 'Verify by calling the official number yourself.', 'Lost money? Call 1930 right away.'],
    hi: ['पैसे न दें, लिंक न खोलें, OTP/PIN न बताएँ।', 'आधिकारिक नंबर पर खुद कॉल करके पुष्टि करें।', 'पैसे गए? तुरंत 1930 पर कॉल करें।'],
    mr: ['पैसे देऊ नका, लिंक उघडू नका, OTP/PIN सांगू नका.', 'अधिकृत नंबरवर स्वतः कॉल करून खात्री करा.', 'पैसे गेले? लगेच 1930 वर कॉल करा.'],
  },

  examples: [
    {
      label: { en: 'Fake KYC SMS', hi: 'नकली KYC SMS', mr: 'बनावट KYC SMS' },
      text: 'Dear Customer, your SBI YONO account will be BLOCKED today due to incomplete KYC. Update your PAN immediately: http://sbi-kyc-update.co.in/verify  - SBI Team',
    },
    {
      label: { en: 'Digital arrest', hi: 'डिजिटल अरेस्ट', mr: 'डिजिटल अरेस्ट' },
      text: 'This is Inspector Rajesh Sharma from Mumbai Cyber Crime. A FedEx parcel in your name with 5 fake passports and MDMA drugs was seized. An FIR is registered against you. You are under digital arrest. Stay on this Skype video call and do not tell anyone. Transfer Rs 2,50,000 to the RBI verification account for clearance or you will be arrested in 2 hours.',
    },
    {
      label: { en: 'Job offer', hi: 'नौकरी का ऑफ़र', mr: 'नोकरीची ऑफर' },
      text: 'Hi! I am Priya from Amazon HR. We have a part-time work-from-home job: like YouTube videos and earn Rs 3000-8000 daily. No experience needed. Join our Telegram group t.me/amzn_task_earn and pay Rs 499 registration to start today. Limited seats!',
    },
  ],

  // "Spot the scam" practice. Lessons come from the tactics above, so they are localized for free.
  quiz: [
    {
      text: 'Dear consumer, your electricity power will be disconnected tonight at 9.30pm as last month bill is not updated. Call electricity officer 98XXXXXX21 immediately.',
      answer: 'SCAM',
      tactics: ['FEAR', 'URGENCY', 'AUTHORITY'],
      why: {
        en: 'Electricity boards never warn you from a personal mobile number or cut power the same night.',
        hi: 'बिजली विभाग निजी मोबाइल नंबर से चेतावनी नहीं देता और उसी रात बिजली नहीं काटता।',
        mr: 'वीज मंडळ खाजगी मोबाइल नंबरवरून इशारा देत नाही आणि त्याच रात्री वीज तोडत नाही.',
      },
    },
    {
      text: '482913 is your OTP for login to HDFC Bank NetBanking. Valid for 5 mins. Do not share it with anyone. -HDFC Bank',
      answer: 'SAFE',
      tactics: [],
      why: {
        en: 'An OTP you requested yourself, with a "do not share" warning and no link, is normal. Just never share it.',
        hi: 'आपके खुद माँगे गए OTP का संदेश, जिसमें "किसी को न बताएँ" लिखा हो और कोई लिंक न हो, सामान्य है। बस इसे किसी को न बताएँ।',
        mr: 'तुम्ही स्वतः मागितलेला OTP, "कोणालाही सांगू नका" इशाऱ्यासह आणि लिंकशिवाय, सामान्य आहे. फक्त तो कोणालाही सांगू नका.',
      },
    },
    {
      text: 'Papa, mera phone kharab ho gaya, ye mera naya number hai. Urgent ₹15,000 bhej do is UPI par, kisi ko mat batana, baad mein explain karunga.',
      answer: 'SCAM',
      tactics: ['TRUST', 'URGENCY', 'SECRECY'],
      why: {
        en: '"New number" + urgent money + "don\'t tell anyone" is a classic trick. Call your child on their old number first.',
        hi: '"नया नंबर" + तुरंत पैसे + "किसी को मत बताना" – यह पुरानी चाल है। पहले बच्चे के पुराने नंबर पर कॉल करें।',
        mr: '"नवीन नंबर" + तातडीने पैसे + "कोणालाही सांगू नका" – ही जुनी युक्ती आहे. आधी मुलाला जुन्या नंबरवर फोन करा.',
      },
    },
    {
      text: 'Hi Aai, I reached Pune safely. The bus was 1 hour late. Will call you after dinner.',
      answer: 'SAFE',
      tactics: [],
      why: {
        en: 'A normal personal message: no link, no money, no pressure.',
        hi: 'सामान्य निजी संदेश: न लिंक, न पैसे, न कोई दबाव।',
        mr: 'साधा वैयक्तिक संदेश: लिंक नाही, पैसे नाहीत, दबाव नाही.',
      },
    },
    {
      text: 'Congratulations! You have won ₹25,00,000 in KBC Lucky Draw. Pay ₹4,999 processing fee to claim. WhatsApp Rana Pratap Singh +92XXXXXXXXXX',
      answer: 'SCAM',
      tactics: ['GREED', 'AUTHORITY'],
      why: {
        en: 'You cannot win a lottery you never entered, and real prizes never ask for a fee.',
        hi: 'जिस लॉटरी में आपने भाग ही नहीं लिया, उसे आप जीत नहीं सकते, और असली इनाम के लिए फ़ीस नहीं लगती।',
        mr: 'ज्या लॉटरीत तुम्ही भागच घेतला नाही ती तुम्ही जिंकू शकत नाही, आणि खऱ्या बक्षिसासाठी फी लागत नाही.',
      },
    },
    {
      text: 'This is Mumbai Cyber Crime. A parcel with drugs in your name is seized. You are under digital arrest. Stay on video call and do not tell family. Transfer funds to RBI verification account.',
      answer: 'SCAM',
      tactics: ['FEAR', 'AUTHORITY', 'SECRECY'],
      why: {
        en: 'There is no "digital arrest" in Indian law. Police never ask for money or keep you on a video call.',
        hi: 'भारतीय कानून में "डिजिटल अरेस्ट" जैसा कुछ नहीं है। पुलिस कभी पैसे नहीं माँगती और न ही वीडियो कॉल पर रोकती है।',
        mr: 'भारतीय कायद्यात "डिजिटल अरेस्ट" असे काही नाही. पोलीस कधीही पैसे मागत नाहीत किंवा व्हिडिओ कॉलवर थांबवून ठेवत नाहीत.',
      },
    },
  ],
};
