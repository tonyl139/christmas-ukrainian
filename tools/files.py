# Rebuilds files.json, the list of files saved for offline use.   python3 tools/files.py
import json,os
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
top=['./','index.html','app.css','app.js','cards.js','files.json','manifest.webmanifest']
rest=[f'{d}/{f}' for d in('data','icons','ears','vendor','audio') for f in sorted(os.listdir(d)) if 'LICENSE' not in f]
json.dump(top+rest,open('files.json','w'),indent=0);print(len(top+rest),'files',round(sum(os.path.getsize(f) for f in top+rest if f!='./')/1e6,1),'MB')
