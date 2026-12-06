import sys, time, json
from playwright.sync_api import sync_playwright
steps = json.loads(sys.argv[1]) if len(sys.argv) > 1 else []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
        args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(viewport={'width':1280,'height':720})
    errs=[]
    pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR: '+str(e)))
    pg.goto('file:///home/claude/cot/www/index.html'); time.sleep(2)
    for st in steps:
        if st[0]=='js': 
            r=pg.evaluate(st[1]); 
            if r is not None: print('JS>', r)
        elif st[0]=='wait': time.sleep(st[1])
        elif st[0]=='shot': pg.screenshot(path=f'/home/claude/cot/test/shots/{st[1]}.png')
        elif st[0]=='key': pg.keyboard.press(st[1])
        elif st[0]=='down': pg.keyboard.down(st[1])
        elif st[0]=='up': pg.keyboard.up(st[1])
    print('\n'.join(errs[:30]) or 'no errors')
    b.close()
