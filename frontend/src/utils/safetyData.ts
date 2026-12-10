export type SupportedLanguage = 'en' | 'te';

export interface DisasterGuide {
  id: 'Flood' | 'Earthquake' | 'Cyclone' | 'Landslide' | 'Fire';
  title: { en: string; te: string };
  badgeColor: string;
  actions: { en: string[]; te: string[] };
}

export const DISASTER_GUIDES: DisasterGuide[] = [
  {
    id: 'Flood',
    title: { en: 'Flood Safety', te: 'వరద భద్రత' },
    badgeColor: 'bg-blue-50 text-[#2563EB] border-blue-200',
    actions: {
      en: [
        'Move to higher ground when safely accessible.',
        'Never walk or drive through floodwater.',
        'Stay away from fallen electrical wires.',
        'Avoid electrical equipment in flooded areas.',
        'Follow official evacuation instructions.',
        'If trapped, seek a safe higher level without entering floodwater.',
      ],
      te: [
        'సురక్షితంగా చేరుకోగలిగితే వెంటనే ఎత్తైన ప్రదేశానికి వెళ్లండి.',
        'వరద నీటిలో నడవవద్దు లేదా వాహనాలు నడపవద్దు.',
        'పడిపోయిన విద్యుత్ తీగలకు దూరంగా ఉండండి.',
        'నీట మునిగిన ప్రాంతాల్లో విద్యుత్ పరికరాలను తాకవద్దు.',
        'అధికారిక తరలింపు సూచనలను పాటించండి.',
        'చిక్కుకుపోతే, వరద నీటిలోకి వెళ్లకుండా సురక్షితమైన పై అంతస్తుకు చేరుకోండి.',
      ],
    },
  },
  {
    id: 'Earthquake',
    title: { en: 'Earthquake Safety', te: 'భూకంప భద్రత' },
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
    actions: {
      en: [
        'Follow Drop, Cover and Hold On during shaking.',
        'Protect your head and neck.',
        'Stay away from windows.',
        'Avoid elevators.',
        'Check for hazards after shaking.',
        'Be prepared for aftershocks.',
      ],
      te: [
        'భూకంపం వచ్చినప్పుడు Drop, Cover మరియు Hold On పాటించండి.',
        'మీ తల మరియు మెడను చేతులతో రక్షించుకోండి.',
        'కిటికీలు మరియు అద్దాలకు దూరంగా ఉండండి.',
        'లిఫ్టులను ఉపయోగించవద్దు.',
        'కంపనం ఆగిన తర్వాత ప్రమాదాలను తనిఖీ చేయండి.',
        'తదుపరి ప్రకంపనలకు (aftershocks) సిద్ధంగా ఉండండి.',
      ],
    },
  },
  {
    id: 'Cyclone',
    title: { en: 'Cyclone Safety', te: 'తుఫాను భద్రత' },
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    actions: {
      en: [
        'Follow official weather warnings.',
        'Evacuate when instructed.',
        'Stay indoors away from windows when advised.',
        'Secure loose objects only when safe.',
        'Keep emergency supplies ready.',
      ],
      te: [
        'అధికారిక వాతావరణ హెచ్చరికలను పాటించండి.',
        'ఆదేశించినప్పుడు సురక్షిత ప్రాంతాలకు తరలి వెళ్లండి.',
        'సూచించినప్పుడు కిటికీలకు దూరంగా ఇంట్లోనే ఉండండి.',
        'సురక్షితంగా ఉన్నప్పుడు మాత్రమే బయట వస్తువులను భద్రపరచండి.',
        'అత్యవసర సామాగ్రిని సిద్ధంగా ఉంచుకోండి.',
      ],
    },
  },
  {
    id: 'Landslide',
    title: { en: 'Landslide Safety', te: 'కొండచరియలు విరిగిపడటం' },
    badgeColor: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
    actions: {
      en: [
        'Move away from the path of moving soil and debris.',
        'Avoid valleys and drainage channels in danger areas.',
        'Watch for unusual ground movement or sounds.',
        'Follow official evacuation instructions.',
      ],
      te: [
        'కదులుతున్న మట్టి మరియు శిథిలాల మార్గం నుండి దూరంగా వెళ్లండి.',
        'ప్రమాదకర ప్రాంతాల్లో లోయలు మరియు నీటి ప్రవాహ మార్గాలకు దూరంగా ఉండండి.',
        'అసాధారణ భూమి కదలికలు లేదా శబ్దాలను గమనించండి.',
        'అధికారిక తరలింపు సూచనలను పాటించండి.',
      ],
    },
  },
  {
    id: 'Fire',
    title: { en: 'Fire Safety', te: 'అగ్నిప్రమాద భద్రత' },
    badgeColor: 'bg-red-50 text-[#DC2626] border-red-200',
    actions: {
      en: [
        'Move away from smoke and flames.',
        'Use safe exits.',
        'Avoid elevators.',
        'Contact emergency services (112 in India).',
        'Do not re-enter a burning building.',
      ],
      te: [
        'పొగ మరియు మంటల నుండి వెంటనే దూరంగా వెళ్లండి.',
        'సురక్షితమైన నిష్క్రమణ మార్గాలను ఉపయోగించండి.',
        'లిఫ్టులను ఉపయోగించవద్దు.',
        'అత్యవసర సేవలను (భారతదేశంలో 112) సంప్రదించండి.',
        'మండుతున్న భవనంలోకి తిరిగి వెళ్లవద్దు.',
      ],
    },
  },
];

export const EMERGENCY_CONTACTS = [
  { label: { en: 'India National Emergency (Police / Fire / Ambulance)', te: 'భారత జాతీయ అత్యవసర నంబర్ (పోలీస్ / అగ్నిమాపక / అంబులెన్స్)' }, number: '112' },
  { label: { en: 'Disaster Management Helpline (NDMA)', te: 'విపత్తు నిర్వహణ హెల్ప్‌లైన్ (NDMA)' }, number: '1078' },
  { label: { en: 'Ambulance Emergency', te: 'అంబులెన్స్ అత్యవసర సేవ' }, number: '108' },
  { label: { en: 'Fire Services', te: 'అగ్నిమాపక సేవలు' }, number: '101' },
];
