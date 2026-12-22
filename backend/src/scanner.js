export const ruleFallback = [
  { pattern: /SELECT\s+.+\s+WHERE\s+.+=['"]?\s*\+\s*(req\.|request\.)/i, title: 'Potential SQL injection', severity: 'High' },
  { pattern: /(dangerouslySetInnerHTML|innerHTML\s*=)/, title: 'Potential cross-site scripting sink', severity: 'High' },
  { pattern: /(api[_-]?key|secret|password)\s*[:=]\s*['"][^'"]{8,}['"]/i, title: 'Possible hardcoded secret', severity: 'Critical' },
  { pattern: /(verify\s*[=:]\s*false|rejectUnauthorized\s*[=:]\s*false)/i, title: 'Insecure TLS configuration', severity: 'Medium' }
];

export function ruleBasedScan(files) {
  const findings = [];
  for (const file of files) {
    const lines = file.content.split('\n');
    ruleFallback.forEach(rule => {
      lines.forEach((line, index) => {
        if (rule.pattern.test(line)) findings.push({
          ruleId: rule.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          title: rule.title,
          description: 'Rule-based heuristic finding; verify manually.',
          severity: rule.severity,
          filePath: file.path,
          line: index + 1,
          verified: true
        });
      });
    });
  }
  return findings;
}

export function aiFallback(content) {
  const suggestions = [];
  if (/eval\s*\(/i.test(content)) suggestions.push({ issue: 'Dynamic code execution', recommendation: 'Avoid eval; use a typed parser or safe allowlist.' });
  if (/console\.log/i.test(content)) suggestions.push({ issue: 'Debug logging', recommendation: 'Remove or gate debug logs to avoid leaking sensitive data.' });
  if (!/try\s*{|catch\s*\(/.test(content) && content.length > 500) suggestions.push({ issue: 'Limited error handling', recommendation: 'Add focused exception handling around fallible operations.' });
  return { source: 'rule-based', suggestions };
}
