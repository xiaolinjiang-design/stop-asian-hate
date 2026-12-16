import { researchQuotes } from './researchQuotes'

export const posterCategories = [...new Set(researchQuotes.map(quote => quote.category))]
let selectedCategory = ''
let selectedQuote = null
export function setPosterCategory(category, quote = null) { selectedCategory = category; selectedQuote = quote }
export function peekPosterCategory() { return selectedCategory }
export function peekPosterQuote() { return selectedQuote }
export function takePosterCategory() { const value = selectedCategory; selectedCategory = ''; selectedQuote = null; return value }
