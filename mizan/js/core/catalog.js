/* Built-in wallet providers and categories. These are labels, not data: nothing
   here holds an amount, and nothing is written to the database until used.
   Provider names only identify the person's own wallets; Mizan is not connected
   to or affiliated with any of them. */

export const WALLET_KINDS = ['cash', 'mobile', 'bank'];

export const PROVIDERS = [
  { id: 'cash', kind: 'cash', code: '', names: { ar: 'نقد', fr: 'Espèces', en: 'Cash' } },
  { id: 'bankily', kind: 'mobile', code: 'BK', names: { ar: 'بنكيلي', fr: 'Bankily', en: 'Bankily' } },
  { id: 'masrvi', kind: 'mobile', code: 'MS', names: { ar: 'مصرفي', fr: 'Masrvi', en: 'Masrvi' } },
  { id: 'sedad', kind: 'mobile', code: 'SD', names: { ar: 'السداد', fr: 'Sedad', en: 'Sedad' } },
  { id: 'bimbank', kind: 'mobile', code: 'BIM', names: { ar: 'بيم بنك', fr: 'BIM Bank', en: 'BIM Bank' } },
  { id: 'bcipay', kind: 'mobile', code: 'BCI', names: { ar: 'BCI PAY', fr: 'BCI PAY', en: 'BCI PAY' } },
  { id: 'custom', kind: 'bank', code: '', names: null }
];
export const providerById = (id) => PROVIDERS.find((p) => p.id === id);

const category = (id, type, ar, fr, en) => ({ id, type, names: { ar, fr, en }, builtIn: true });

export const BUILT_IN_CATEGORIES = [
  category('expense.food', 'expense', 'الغذاء والتموين', 'Alimentation', 'Food and groceries'),
  category('expense.home', 'expense', 'السكن', 'Logement', 'Housing'),
  category('expense.bills', 'expense', 'الماء والكهرباء', 'Eau et électricité', 'Water and electricity'),
  category('expense.telecom', 'expense', 'الاتصالات والإنترنت', 'Téléphone et internet', 'Phone and internet'),
  category('expense.transport', 'expense', 'النقل', 'Transport', 'Transport'),
  category('expense.health', 'expense', 'الصحة', 'Santé', 'Health'),
  category('expense.education', 'expense', 'التعليم', 'Éducation', 'Education'),
  category('expense.family', 'expense', 'الأسرة', 'Famille', 'Family'),
  category('expense.clothing', 'expense', 'الملابس', 'Vêtements', 'Clothing'),
  category('expense.charity', 'expense', 'الزكاة والصدقة', 'Zakat et aumône', 'Zakat and charity'),
  category('expense.fees', 'expense', 'رسوم الخدمات والتحويل', 'Frais de service et de transfert', 'Service and transfer fees'),
  category('expense.other', 'expense', 'مصروفات أخرى', 'Autres dépenses', 'Other expenses'),
  category('income.salary', 'income', 'الراتب', 'Salaire', 'Salary'),
  category('income.trade', 'income', 'التجارة', 'Commerce', 'Trade'),
  category('income.freelance', 'income', 'العمل الحر', 'Travail indépendant', 'Freelance work'),
  category('income.gift', 'income', 'الهدايا والمساعدات', 'Dons et aides', 'Gifts and support'),
  category('income.other', 'income', 'دخل آخر', 'Autres revenus', 'Other income')
];
export const fallbackCategory = (type) => `${type}.other`;

/* Display names. A custom name wins; otherwise the built-in one is localised. */
export const walletName = (wallet, lang) =>
  wallet.name || providerById(wallet.provider)?.names?.[lang] || '';
export const categoryName = (cat, lang) => (cat ? cat.name || cat.names[lang] : '');
