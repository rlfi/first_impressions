import re
src = open('preview-src/base.html').read()  # source of the app (the old design); build writes index.html
theme = open('preview-src/theme.css').read()
js = open('preview-src/app.js').read()
s = src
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

# Elevators (redesign only): two elevators, each serving both levels
old = "  {id:18, num:3, name:'Guest Services – Ground Floor"
assert old in s
s = s.replace(old, """  {id:30, num:'E', name:'Elevator – Atrium', floor:'upper', desc:"Main Level elevator in the Atrium, near Guest Services. Goes down to the Ground Floor Concourse on Level 1.", entrance:'Atrium Entrance (Door N)', color:'#3D6FB4', icon:'elevator', x:52.7, y:38.7},
  {id:31, num:'E', name:'Elevator – By the Chapel', floor:'upper', desc:"Main Level elevator next to the Chapel, just inside the Main Entrance. Goes down to Level 1 by the Worship Center balcony.", entrance:'Main Entrance (Door K)', color:'#3D6FB4', icon:'elevator', x:78.5, y:79.1},
  {id:32, num:'E', name:'Elevator – Ground Floor Concourse', floor:'main', desc:"Level 1 elevator at the end of the Ground Floor Concourse, by the stairs up to the Atrium (Door N).", entrance:'Door C or Door J', color:'#3D6FB4', icon:'elevator', x:67.7, y:59.6},
  {id:33, num:'E', name:'Elevator – Worship Center Balcony', floor:'main', desc:"Level 1 elevator by the Worship Center balcony. Goes up to the Main Level next to the Chapel.", entrance:'Main Entrance (Door K)', color:'#3D6FB4', icon:'elevator', x:85.6, y:88.0},
""" + old, 1)
old = "    restroom:'"
assert old in s
s = s.replace(old, "    elevator:'<rect x=\"4\" y=\"3\" width=\"16\" height=\"18\" rx=\"2\"/><path d=\"M9 10l3-3 3 3\"/><path d=\"M9 14l3 3 3-3\"/>',\n" + old, 1)
old = "const chatRules = ["
assert old in s
s = s.replace(old, old + """
  {kw:["elevator", "elevators", "lift", "wheelchair", "accessible", "accessibility", "stairs"], a:"<b>Elevators</b> — Two elevators connect the Main Level and Level 1: one in the Atrium (Door N), down to the Ground Floor Concourse; and one next to the Chapel (Door K), down to Level 1 by the Worship Center balcony. Search \\"elevator\\" or open the Campus Map and tap one for directions."},""", 1)

# Main Level layout update (redesign): Guest Services moved by Door K; Word Shop Bookstore where Guest Services was
old = "icon:'info', x:71.2, y:70.6}"
assert s.count(old)==1
s = s.replace(old, "icon:'info', x:69.8, y:76.5}", 1)
old = "  {id:4, num:4, name:'Community Room'"
assert old in s
s = s.replace(old, """  {id:34, num:'B', name:'Word Shop Bookstore', floor:'upper', desc:'Bookstore on the Main Level Concourse, just behind Guest Services as you come in the Main Entrance.', entrance:'Main Entrance (Door K)', color:'#2C3E63', icon:'bag', x:71.2, y:70.6},
""" + old, 1)
s = s.replace("map-main-level.png?v=2", "map-main-level.png?v=3")

# Wi-Fi: WINSOULS is the password
old = 'a:"<b>Wi-Fi:</b> WINSOULS"'
assert old in s
s = s.replace(old, 'a:"<b>Wi-Fi password:</b> WINSOULS"', 1)

# Find a Ministry: editorial intro + search shortcut
old = '''      <div class="pill-toggle" id="ministry-toggle"></div>
      <div id="ministry-list"></div>'''
assert old in s
s = s.replace(old, '''      <div class="px-search" onclick="go('search')"><svg class="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>Search ministries, rooms or leaders…</div>
''' + old, 1)
s = s.replace('<h1>Where Does This Ministry Meet?</h1>', '<h1>Find a Ministry</h1>', 1)

# Nursery intro
old = '''      <div class="pill-toggle" id="nursery-toggle"></div>'''
assert old in s
s = s.replace(old, '''''' + old, 1)

old = '''    <div class="animal-card"><span class="animal-emoji">${emoji}</span><span class="name">${name}</span></div>`).join('');'''
assert old in s
s = s.replace(old, '''    <div class="animal-card"><img class="animal-ill" src="illus/${name==='The Big Room'?'big-room':name.toLowerCase()}.svg" alt=""><span class="name">${name}</span></div>`).join('');''')

# ---------- 2.1: photo heroes on Map / Ministry / Guide / Nursery ----------
BACK='<svg class="i" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>'
SRCH='<svg class="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
def hero(photo, eye, title, sub, cls=''):
    return (f'<div class="ph-hero {cls}" style="background-image:url({photo})">'
            f'<div class="ph-top"><button class="ph-btn" onclick="back()" aria-label="Back">{BACK}</button>'
            f'<div class="lx-brand"><img class="lx-logo" src="logo-white.png" alt=""><div class="lx-word">RESLIFE</div></div>'
            f'<button class="ph-btn" style="margin-left:auto" onclick="go(\'search\')" aria-label="Search">{SRCH}</button></div>'
            f'<div class="ph-text"><div class="ph-eye">{eye}</div><div class="ph-h">{title}</div><div class="ph-sub">{sub}</div></div></div>\n')

def after(marker, html, start):
    i = s.find(marker, s.find(start))
    assert i > 0, marker
    j = i + len(marker)
    return s[:j] + html + s[j:]

s = after('<div class="scroll">', hero('hero.jpg','CAMPUS MAP','Find Your Way.','Explore the campus, find rooms, and get where you need to go.','ph-map'), 'id="screen-map"')
s = after('<div class="scroll">', hero('photos/hero-ministry.jpg','FIND A MINISTRY',"There&rsquo;s a place<br>for you.",'Find your people. Discover your place.','ph-pad'), 'id="screen-ministry"')
s = after('<div class="scroll">', hero('photos/hero-nursery.jpg','NURSERY ROOMS','A Safe, Caring Place<br>for Your Child.',"Find your child&rsquo;s room by animal name."), 'id="screen-nursery"')
old_g = '<div class="scroll" id="guide-body"></div>'
assert old_g in s
s = s.replace(old_g, '<div class="scroll">' + hero('photos/hero-guide.jpg','GUEST EXPERIENCE GUIDE','Make every<br>welcome matter.','Practical guidance, best practices and tools for an exceptional guest experience.','ph-pad') + '<div id="guide-body"></div></div>', 1)

# Guest Services: three separate desks, named by location instead of one catch-all name
for rid, nm in [(3,'Guest Services – Main Entrance (Door K)'),(17,'Guest Services – Atrium (Door N)'),(18,'Guest Services – Ground Floor (Doors C & J)')]:
    key = f"{{id:{rid}, num:3, name:'Guest Services (Doors K, N, C & J)'"
    s = s.replace(key, f"{{id:{rid}, num:3, name:'{nm}'")

# Home Screen manifest (cache-busted)
s = s.replace('<link rel="manifest" href="manifest.json">', '<link rel="manifest" href="manifest.json?v=2">', 1)

# ---------- 2.2: compact navy headers on utility screens ----------
def uxhead(eye, title, sub='', back=True, extra=''):
    b = f'<button class="ph-btn" onclick="back()" aria-label="Back">{BACK}</button>' if back else ''
    return (f'<div class="ux-head"><div class="ph-top">{b}'
            f'<div class="lx-brand"><img class="lx-logo" src="logo-white.png" alt=""><div class="lx-word">RESLIFE</div></div>{extra}</div>'
            f'<div class="ux-eye">{eye}</div><div class="ux-h">{title}</div>' + (f'<div class="ux-sub">{sub}</div>' if sub else '') + '</div>\n')
for sid, args in [
    ('contacts', ('STAY CONNECTED','Important Contacts','Tap a number to call.')),
    ('captains', ('SERVING','Contact Your Captain','Pick your team, then tap your captain to text them.')),
    ('search',   ('FIND ANYTHING','Search','Ministries, rooms, and common questions.', False)),
    ('chat',     ('ASK RESLIFE','ResLife Assistant','Times, ages, locations, and how to help a guest.', False)),
    ('more',     ('MORE','More','Guides, nursery rooms, and team resources.', False)),
]:
    marker = f'<div class="screen" id="screen-{sid}">'
    assert marker in s, sid
    s = s.replace(marker, marker + '\n' + uxhead(*args), 1)

# separate pages open in the redesign theme when reached from the preview
for page in ['catch-team.html','seating.html','sms-signup.html']:
    s = s.replace("'"+page+"'", "'"+page+"?theme=2'").replace('"'+page+'"', '"'+page+'?theme=2"')

# JS at end of main script
i = s.rfind("</script>")
s = s[:i] + js + "\n" + s[i:]
open('index.html', 'w').write(s)
# PREVIEW: live app + preview-only changes (preview-src/preview.css / preview.js). Promote by moving them into theme.css / app.js.
pv = s.replace("<title>", "<title>[Preview] ", 1)
pv = pv.replace('<link rel="manifest" href="manifest.json?v=2">', '<link rel="manifest" href="manifest-preview.json?v=1">', 1)
pv = pv.replace('<meta name="apple-mobile-web-app-title" content="ResLife Hub">', '<meta name="apple-mobile-web-app-title" content="Hub Preview">', 1)
import os
if os.path.exists('preview-src/preview.css'): pv = pv.replace("</style>", open('preview-src/preview.css').read() + "\n</style>", 1)
if os.path.exists('preview-src/preview.js'):
    j = pv.rfind("</script>"); pv = pv[:j] + open('preview-src/preview.js').read() + "\n" + pv[j:]
open('hub-preview.html', 'w').write(pv)
print("built")
