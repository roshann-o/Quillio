function calculateReadingTime(content = '') {
  const plainText = String(content)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`\-\[\]()!]/g, ' ')
    .trim();
  const words = plainText ? plainText.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(words / 200));
}

module.exports = calculateReadingTime;
