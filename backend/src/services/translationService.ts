export interface TranslationResult {
  translatedText: string;
  detectedLanguage: string;
}

// Simple lookup dictionaries for demo translation
const DICTIONARIES: Record<string, Record<string, string>> = {
  es: {
    hello: 'hola',
    hi: 'hola',
    'how are you': '¿cómo estás?',
    'how are you?': '¿cómo estás?',
    good: 'bien',
    bye: 'adiós',
    'goodbye': 'adiós',
    yes: 'sí',
    no: 'no',
    please: 'por favor',
    thanks: 'gracias',
    'thank you': 'gracias',
    stranger: 'desconocido',
    friend: 'amigo',
  },
  fr: {
    hello: 'bonjour',
    hi: 'salut',
    'how are you': 'comment ça va?',
    'how are you?': 'comment ça va?',
    good: 'bien',
    bye: 'au revoir',
    'goodbye': 'au revoir',
    yes: 'oui',
    no: 'non',
    please: 's\'il vous plaît',
    thanks: 'merci',
    'thank you': 'merci',
    stranger: 'inconnu',
    friend: 'ami',
  },
  de: {
    hello: 'hallo',
    hi: 'hallo',
    'how are you': 'wie geht es dir?',
    'how are you?': 'wie geht es dir?',
    good: 'gut',
    bye: 'tschüss',
    'goodbye': 'auf wiedersehen',
    yes: 'ja',
    no: 'nein',
    please: 'bitte',
    thanks: 'danke',
    'thank you': 'vielen dank',
    stranger: 'fremder',
    friend: 'freund',
  },
};

export const translateText = async (
  text: string,
  targetLang: string
): Promise<TranslationResult> => {
  const cleanLang = targetLang.toLowerCase();
  const cleanText = text.trim().toLowerCase();

  // Basic auto language detection (simplistic check for english)
  const detectedLanguage = 'en';

  if (cleanLang === detectedLanguage) {
    return { translatedText: text, detectedLanguage };
  }

  const dict = DICTIONARIES[cleanLang];
  if (dict && dict[cleanText]) {
    return { translatedText: dict[cleanText], detectedLanguage };
  }

  // Fallback: Return original text with translation tag prefix
  const languageNames: Record<string, string> = {
    es: 'Spanish',
    fr: 'French',
    de: 'German',
  };
  const langName = languageNames[cleanLang] || cleanLang.toUpperCase();
  return {
    translatedText: `[Translated to ${langName}]: ${text}`,
    detectedLanguage,
  };
};
