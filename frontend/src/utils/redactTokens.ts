const TOKEN_PARAMETER = /([?&]token=)[^&#]+/gi;

export function redactTokens(url: string): string {
  return url.replace(TOKEN_PARAMETER, "$1redacted");
}
