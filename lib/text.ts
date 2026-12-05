const GENERIC_PATTERNS = [
  /this (?:may|might) contain/i,
  /this contains/i,
  /this pin was discovered/i,
  /discovered by/i,
  /image may contain/i,
  /may be an image of/i,
  /no photo description/i,
  /esta (?:imagen|foto) (?:puede|podria|podría) contener/i,
  /esto (?:puede|podria|podría) contener/i,
  /esta imagen contiene/i,
  /puede contener/i,
  /descubiert[oa] por/i,
  /descubre ideas/i,
]

export function isGenericPinterestText(value?: string | null) {
  if (!value) return true
  const text = value.trim()
  if (!text) return true
  return GENERIC_PATTERNS.some((pattern) => pattern.test(text))
}

export function cleanPinTexts(title?: string | null, description?: string | null) {
  return {
    title: isGenericPinterestText(title) ? null : String(title).trim(),
    description: isGenericPinterestText(description) ? null : String(description).trim(),
  }
}
