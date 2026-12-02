const fs = require('fs');
let src = fs.readFileSync('src/lib/LocaleContext.tsx', 'utf8');

// Fix parameter order: (locale, key) -> (key, locale)
src = src.replace(
  "t: (key: keyof Dict) => translate(locale, key),",
  "t: (key: keyof Dict) => translate(key, locale),"
);

src = src.replace(
  "monthName: (m: number) => getMonthName(locale, m),",
  "monthName: (m: number) => getMonthName(m, locale),"
);

src = src.replace(
  "monthNames: () => getMonthNames(locale),",
  "monthNames: () => getMonthNames(locale),"
);

fs.writeFileSync('src/lib/LocaleContext.tsx', src, 'utf8');
console.log('✓ صلحت ترتيب الـ parameters في LocaleContext');
