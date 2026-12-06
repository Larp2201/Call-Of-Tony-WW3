#!/usr/bin/env python3
"""Bundle src/*.js into one self-contained www/index.html."""
import pathlib

root = pathlib.Path(__file__).parent
js = "\n".join(p.read_text() for p in sorted((root / "src").glob("*.js")))
html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#000000">
<title>Call of Tony: WW3</title>
<style>
html,body{{margin:0;padding:0;background:#000;width:100%;height:100%;overflow:hidden;position:fixed;inset:0;
  touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:none;cursor:default}}
canvas{{position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none}}
#c{{image-rendering:pixelated;image-rendering:crisp-edges}}
</style>
</head>
<body>
<canvas id="c"></canvas>
<canvas id="h"></canvas>
<script>
"use strict";
{js}
</script>
</body>
</html>
"""
out = root.parent / "www" / "index.html"
out.parent.mkdir(exist_ok=True)
out.write_text(html)
print(f"wrote {out} ({len(html)//1024} KB)")
