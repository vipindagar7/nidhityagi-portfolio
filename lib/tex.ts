import katex from "katex"

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/**
 * Turns text with $inline$ and $$display$$ LaTeX into safe HTML.
 * Runs on the server only, so visitors never download the KaTeX script.
 */
export function renderTex(text: string): string {
  return text
    .split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g)
    .map((part) => {
      const display = part.startsWith("$$") && part.length > 4
      const inline = !display && part.startsWith("$") && part.length > 2
      if (!display && !inline) return escapeHtml(part)
      return katex.renderToString(part.slice(display ? 2 : 1, display ? -2 : -1), {
        displayMode: display,
        throwOnError: false,
      })
    })
    .join("")
}
