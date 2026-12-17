export function canOfferCommunityShare(mode, nativeShare, text, signature = '') {
  return !nativeShare && Boolean(text.trim()) && (mode === 'story' || (mode === 'research' && Boolean(signature.trim())))
}
