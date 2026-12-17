import type { ThemeId } from './types';

export type ThemeCopy = {
  id: ThemeId;
  label: string;
  urduLabel: string;
  taglineUrdu: string;
  taglineSub: string;
  heroTitle: string;
  heroSubtitle: string;
  createUrdu: string;
  createHeading: string;
  createSubtitle: string;
  pickUrdu: string;
  pickHeading: string;
  pickSubtitle: string;
  pickButton: string;
  resultsUrdu: string;
  waitingUrdu: string;
  copyButton: string;
};

export const THEMES: Record<ThemeId, ThemeCopy> = {
  chai: {
    id: 'chai',
    label: 'Chai',
    urduLabel: 'چائے',
    taglineUrdu: 'جب یار ملیں، تب وقت بنے',
    taglineSub: 'When friends meet, the moment is made.',
    heroTitle: 'Find the hour everyone is free, 24/7.',
    heroSubtitle:
      'Skip 40 WhatsApp messages. Create a live plan for any day and any hour, share one link, and watch everyone’s availability sync in real time.',
    createUrdu: 'چائے ٹھنڈی ہونے سے پہلے وقت پکا کرو!',
    createHeading: 'Naya plan',
    createSubtitle: 'Pick any start date and any hours of the day or night.',
    pickUrdu: 'آپ کب فارغ ہیں؟ بس سلاٹس ٹچ کریں اور بھیج دیں',
    pickHeading: 'Aap kab free hain?',
    pickSubtitle: 'Tap or drag across the hours you can make it.',
    pickButton: 'Save & share my hours',
    resultsUrdu: 'لو جی! سب کی فرصت کا بہترین وقت مل گیا',
    waitingUrdu: 'یاروں کا انتظار ہے — لنک واٹس ایپ پر بھیجیں',
    copyButton: 'Copy WhatsApp message',
  },
  truck: {
    id: 'truck',
    label: 'Truck Art',
    urduLabel: 'ٹرک آرٹ',
    taglineUrdu: 'دیکھ مگر پیار سے — وقت نکال یار سے!',
    taglineSub: 'Look with love — make time for your squad!',
    heroTitle: 'One link to lock the plan, day or night.',
    heroSubtitle:
      'Full 24/7 scheduling from midnight chai runs to early morning drives. Everyone updates the same live link — zero sign-up needed.',
    createUrdu: 'ہارن بجاؤ، پلان بناؤ، چوبیس گھنٹے آزاد!',
    createHeading: 'Plan banao, boss',
    createSubtitle: 'Any day of the week, any hour around the clock.',
    pickUrdu: 'کب فری ہو بھائی؟ باتیں چھوڑو، سلاٹس دباؤ!',
    pickHeading: 'Kab free ho, bhai?',
    pickSubtitle: 'Tap or swipe every hour your schedule is open.',
    pickButton: 'Lock in my slots',
    resultsUrdu: 'گاڑی چل نکلی! سب کا مشترکہ ٹائم تیار ہے',
    waitingUrdu: 'ابھی سواری باقی ہے — دوستوں کو آواز دو!',
    copyButton: 'Copy for WhatsApp',
  },
};
