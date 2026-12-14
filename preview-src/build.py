import re
src = open('index.html').read()
theme = open('preview-src/theme.css').read()
js = open('preview-src/app.js').read()
s = src.replace("<title>", "<title>[Preview] ", 1)
s = s.replace("</style>", theme + "\n</style>", 1)

# Home: photo hero + body container (Catch Team is just a link inside)
old = '      <a class="cap-banner" id="cap-banner"'
assert old in s
s = s.replace(old, '''      <div class="lx-hero">
        <div class="lx-top"><div class="lx-brand"><img class="lx-logo" src="logo-white.png" alt=""><div class="lx-word">RESLIFE</div></div><div class="lx-bell" id="lx-bell"></div></div>
        <div class="lx-hello"><div class="lx-date" id="lx-date"></div><div class="lx-h1" id="lx-greet"></div><div class="lx-tag">See a need. Fill a need.</div></div>
      </div>
      <div class="lx-body" id="lx-body"></div>
''' + old, 1)
s = s.replace('<div class="tiles" id="home-tiles"></div>', '<div class="tiles" id="home-tiles"></div>', 1)

# Find a Ministry: editorial intro + search shortcut
old = '''      <div class="pill-toggle" id="ministry-toggle"></div>
      <div id="ministry-list"></div>'''
assert old in s
s = s.replace(old, '''      <div class="px-intro"><div class="px-kick">FIND YOUR PLACE</div><div class="px-h">There's a place<br>for you.</div>
        <div class="px-sub">Every ministry, every room, every service.</div></div>
      <div class="px-search" onclick="go('search')"><svg class="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>Search ministries, rooms or leaders…</div>
''' + old, 1)
s = s.replace('<h1>Where Does This Ministry Meet?</h1>', '<h1>Find a Ministry</h1>', 1)

# Nursery intro
old = '''      <div class="pill-toggle" id="nursery-toggle"></div>'''
assert old in s
s = s.replace(old, '''      <div class="px-intro"><div class="px-h">Find Your<br>Nursery Room</div><div class="px-sub">Choose the child's room by animal name.</div></div>
''' + old, 1)

old = '''    <div class="animal-card"><span class="animal-emoji">${emoji}</span><span class="name">${name}</span></div>`).join('');'''
assert old in s
s = s.replace(old, '''    <div class="animal-card"><img class="animal-ill" src="illus/${name==='The Big Room'?'big-room':name.toLowerCase()}.svg" alt=""><span class="name">${name}</span></div>`).join('');''')

# JS at end of main script
i = s.rfind("</script>")
s = s[:i] + js + "\n" + s[i:]
open('hub-preview.html', 'w').write(s)
print("built")
