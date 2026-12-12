function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

const TOKEN_REGEX =
  /(\/\/.*$|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`)|\b(import|export|from|function|return|const|let|var|if|else|for|while|do|switch|case|break|continue|try|finally|catch|throw|new|class|extends|implements|interface|type|enum|public|private|protected|readonly|get|set|async|await|this|super|true|false|undefined|null|void|typeof|instanceof|in|as)\b|\b(reactive|ref|shallowRef|toRefs|toRef|computed|effect|watch|watchEffect|watchPostEffect|watchSyncEffect|onEffectCleanup|onWatcherCleanup|signal|effectScope|startBatch|endBatch|track|trackDep|trackRef|trigger|triggerDep|triggerRef|link|unlink|propagate|shallowPropagate|checkDirty|walkDirty|startTracking|endTracking|prepareDeps|cleanupDeps|refreshComputed|isDirty|traverse|flush|activeSub|setActiveSub|ReactiveFlags|EffectFlags|WatcherEffect|RenderWatcherEffect|ComputedRefImpl|ReactiveEffect|RefImpl|Dep|Link)\b|\b(\d+)\b/gm

export function highlightCodeLine(line: string): string {
  if (!line || !line.trim()) return line ? escapeHtml(line) : '&nbsp;'
  let result = ''
  let lastIndex = 0
  TOKEN_REGEX.lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = TOKEN_REGEX.exec(line)) !== null) {
    if (match.index > lastIndex) {
      result += escapeHtml(line.slice(lastIndex, match.index))
    }
    const [full, comment, str, keyword, coreApi, num] = match
    const escaped = escapeHtml(full)
    if (comment !== undefined) {
      result += `<span class="text-slate-400 dark:text-slate-500 italic">${escaped}</span>`
    } else if (str !== undefined) {
      result += `<span class="text-amber-600 dark:text-amber-300">${escaped}</span>`
    } else if (keyword !== undefined) {
      result += `<span class="text-purple-600 dark:text-purple-400 font-medium">${escaped}</span>`
    } else if (coreApi !== undefined) {
      result += `<span class="text-emerald-600 dark:text-emerald-300 font-semibold">${escaped}</span>`
    } else if (num !== undefined) {
      result += `<span class="text-sky-600 dark:text-sky-300">${escaped}</span>`
    } else {
      result += escaped
    }
    lastIndex = TOKEN_REGEX.lastIndex
  }

  if (lastIndex < line.length) {
    result += escapeHtml(line.slice(lastIndex))
  }
  return result
}

/**
 * Estimates visual pixel width of mixed Chinese/ASCII text at a given font size.
 */
export function estimateTextWidth(text: string, fontSize = 11): number {
  let width = 0
  for (const ch of text) {
    width += ch.charCodeAt(0) > 255 ? fontSize * 1.04 : fontSize * 0.62
  }
  return Math.ceil(width)
}
