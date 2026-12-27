#!/usr/bin/env python3
"""Build the single-file offline browser application from checked-in source."""
from pathlib import Path
import hashlib,json
root=Path(__file__).resolve().parents[1]
src=root/'src'
text=(src/'index.html').read_text()
csp="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'\">"
text=text.replace('<meta charset="utf-8">','<meta charset="utf-8">\n'+csp)
text=text.replace('<link rel="stylesheet" href="style.css">','<style>\n'+(src/'style.css').read_text()+'\n</style>')
for f in ['engine.js','benchmark_results.js','app.js']:
    script=(src/f).read_text().replace('</script','<\\/script')
    text=text.replace(f'<script defer src="{f}"></script>','')
    text=text.replace('</body>',f'<script>\n{script}\n</script>\n</body>')
out=root/'dist'/'MindHealthAnalytics.html';out.parent.mkdir(exist_ok=True)
out.write_text(text)
manifest={'project':'MindHealth Analytics','release':'browser-release','artifact':'dist/MindHealthAnalytics.html','sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'bytes':out.stat().st_size,'source_files':{f:hashlib.sha256((src/f).read_bytes()).hexdigest() for f in ['index.html','style.css','engine.js','benchmark_results.js','app.js']},'build_method':'Deterministic offline concatenation; Python 3 standard library.'}
(root/'validation'/'build_manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(out.name,manifest['sha256'],manifest['bytes'])
