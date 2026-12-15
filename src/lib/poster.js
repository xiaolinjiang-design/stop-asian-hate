export const posterCategories = ['Minimisation or dismissal', 'Racist or xenophobic epithets', 'Verbal harassment', 'Physical abuse', 'Being looked down upon', 'Exclusion', 'Workplace discrimination', 'Discrimination in services', 'Institutional racism', 'Ethnic stereotyping', 'Sexual or gender-based harassment']
let selectedCategory = ''
let selectedQuote = null
export function setPosterCategory(category, quote = null) { selectedCategory = category; selectedQuote = quote }
export function peekPosterCategory() { return selectedCategory }
export function peekPosterQuote() { return selectedQuote }
export function takePosterCategory() { const value = selectedCategory; selectedCategory = ''; selectedQuote = null; return value }
